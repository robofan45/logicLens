"""Train-side tools: weight pinning, ONNX contract verification, backend-identical decoding."""
import hashlib
import sys
from pathlib import Path

import numpy as np
import pytest
from PIL import Image

ML_DIR = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ML_DIR / "train"))

import onnx_infer  # noqa: E402
import train as train_mod  # noqa: E402
from tools import eval_e2e, stress  # noqa: E402


@pytest.mark.parametrize("truth,prediction", [
    ("TON(T,1000,0);", "TON(T,1000);"),
    ("TON(T,1000);", "TON(T,1000,?);"),
])
def test_operand_accuracy_penalizes_wrong_arity(truth: str, prediction: str) -> None:
    score = eval_e2e.score(truth, [prediction])
    assert score["program_exact"] == 0
    assert score["ops_ok"] == 2 and score["ops"] == 3


def test_empty_evaluation_does_not_replace_a_report(tmp_path: Path) -> None:
    report = tmp_path / "report.json"
    report.write_text("previous")
    with pytest.raises(SystemExit):
        eval_e2e.main(["--data", str(tmp_path), "--out", str(report)])
    assert report.read_text() == "previous"


def test_failed_requests_fail_evaluation(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> None:
    data = tmp_path / "meta" / "test"
    data.mkdir(parents=True)
    (data / "test.json").write_text('{"image":"test.png","llt":"END();"}')

    def failure(url: str, path: Path) -> dict:
        raise TimeoutError("backend unavailable")

    monkeypatch.setattr(eval_e2e, "post_image", failure)
    assert eval_e2e.main(["--data", str(tmp_path), "--out", str(tmp_path / "report.json")]) == 1


def test_short_latency_runs_still_measure_an_image(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> None:
    from evaluate import latency

    class FakeDetector:
        impl = "test"

        def __call__(self, image: Image.Image) -> list:
            return []

    monkeypatch.setattr(onnx_infer, "OnnxDetector", lambda *args, **kwargs: FakeDetector())
    sample = tmp_path / "sample.png"
    Image.new("RGB", (16, 16)).save(sample)
    result = latency(tmp_path / "model.onnx", [sample], threads=1)
    assert result["images"] == 1
    assert result["p50_ms"] == result["p95_ms"]


def test_concurrency_reports_worker_errors(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> None:
    def broken_detector(image: Image.Image) -> list:
        raise RuntimeError("inference failed")

    monkeypatch.setattr(onnx_infer, "OnnxDetector", lambda *args, **kwargs: broken_detector)
    Image.new("RGB", (16, 16)).save(tmp_path / "sample.png")
    with pytest.raises(RuntimeError, match="inference failed"):
        stress.concurrency(tmp_path / "model.onnx", tmp_path, threads_max=2, per_step_s=0.01)


def test_unpinned_or_tampered_weights_are_refused(tmp_path):
    fake = tmp_path / "yolov8n.pt"
    fake.write_bytes(b"not the real checkpoint")
    with pytest.raises(SystemExit, match="does not match the pinned"):
        train_mod.check_weights(fake, allow_unpinned=False)
    other = tmp_path / "mystery.pt"
    other.write_bytes(b"x")
    with pytest.raises(SystemExit, match="not pinned"):
        train_mod.check_weights(other, allow_unpinned=False)
    train_mod.check_weights(other, allow_unpinned=True)            # explicit opt-in for own checkpoints
    train_mod.check_weights(tmp_path / "yolov8n.yaml", allow_unpinned=False)  # yaml: nothing unpickled
    renamed = tmp_path / "Yolov8n.PT"
    renamed.write_bytes(b"not the real checkpoint")
    with pytest.raises(SystemExit, match="does not match the pinned"):
        train_mod.check_weights(renamed, allow_unpinned=True)
    with pytest.raises(SystemExit, match="model must be"):
        train_mod.check_weights(tmp_path / "yolov8n", allow_unpinned=False)


def test_the_downloaded_pretrained_weights_match_the_pin():
    path = ML_DIR / "train" / "weights" / "yolov8n.pt"
    if not path.is_file():
        pytest.skip("pretrained weights not downloaded")
    assert hashlib.sha256(path.read_bytes()).hexdigest() == train_mod.PINNED_WEIGHTS["yolov8n.pt"]


def test_training_never_flips_images():
    assert train_mod.HYP["fliplr"] == 0.0 and train_mod.HYP["flipud"] == 0.0


def _constant_model(path: Path, prediction: np.ndarray, imgsz: int = 64):
    onnx = pytest.importorskip("onnx")
    from onnx import TensorProto, helper, numpy_helper
    const = numpy_helper.from_array(prediction.astype(np.float32), name="pred")
    zero = numpy_helper.from_array(np.zeros((1,), np.float32), name="zero")
    nodes = [helper.make_node("ReduceMean", ["images"], ["m"], keepdims=0),
             helper.make_node("Mul", ["m", "zero"], ["z"]),
             helper.make_node("Add", ["pred", "z"], ["output0"])]
    graph = helper.make_graph(nodes, "g", [helper.make_tensor_value_info("images", TensorProto.FLOAT, [1, 3, imgsz, imgsz])],
                              [helper.make_tensor_value_info("output0", TensorProto.FLOAT, list(prediction.shape))],
                              initializer=[const, zero])
    model = helper.make_model(graph, opset_imports=[helper.make_opsetid("", 12)])
    model.ir_version = 7
    onnx.save(model, str(path))
    return path


def test_verify_onnx_accepts_the_backend_contract(tmp_path):
    import export
    n = sum((64 // s) ** 2 for s in (8, 16, 32))
    pred = np.zeros((1, 48, n), np.float32)
    pred[0, 4 + 3, 5] = 0.9
    report = export.verify_onnx(_constant_model(tmp_path / "ok.onnx", pred), 44, 64)
    assert report["output_shape"] == [1, 48, n] and not report["has_nms"] and report["opset"] == 12


def test_verify_onnx_rejects_a_wrong_class_count(tmp_path):
    import export
    n = sum((64 // s) ** 2 for s in (8, 16, 32))
    with pytest.raises(export.ExportCheckError, match="output"):
        export.verify_onnx(_constant_model(tmp_path / "bad.onnx", np.zeros((1, 4 + 80, n), np.float32)), 44, 64)


def test_verify_onnx_reports_invalid_input_size_before_inference(tmp_path: Path) -> None:
    import export

    path = _constant_model(tmp_path / "small.onnx", np.zeros((1, 48, 84), np.float32))
    with pytest.raises(export.ExportCheckError, match="input"):
        export.verify_onnx(path, 44, 736)


def test_verify_onnx_reports_invalid_output_rank_before_scoring(tmp_path: Path) -> None:
    import export

    path = _constant_model(tmp_path / "flat.onnx", np.zeros(48, np.float32))
    with pytest.raises(export.ExportCheckError, match="output"):
        export.verify_onnx(path, 44, 64)


def test_verify_onnx_survives_python_O(tmp_path):
    """The contract checks are explicit raises, so `python -O` cannot strip them."""
    import subprocess
    n = sum((64 // s) ** 2 for s in (8, 16, 32))
    bad = _constant_model(tmp_path / "bad.onnx", np.zeros((1, 4 + 80, n), np.float32))
    code = ("import sys, pathlib; sys.path.insert(0, %r); import export\n"
            "try:\n    export.verify_onnx(pathlib.Path(%r), 44, 64)\nexcept export.ExportCheckError:\n    print('REJECTED')\n"
            % (str(ML_DIR / "train"), str(bad)))
    out = subprocess.run([sys.executable, "-O", "-c", code], capture_output=True, text=True, timeout=120)
    assert "REJECTED" in out.stdout, out.stderr


@pytest.mark.parametrize("size", [(1, 4096), (4096, 1)])
def test_letterbox_preserves_very_thin_images(size: tuple[int, int]) -> None:
    image = Image.new("RGB", size, "white")
    arr, _, _ = onnx_infer._local_letterbox(image, (128, 128))
    assert arr.shape == (128, 128, 3)
    assert np.count_nonzero(arr[:, :, 0] == 255) == 128


def test_local_decoder_matches_the_backend_decoder():
    letterbox, decode, impl = onnx_infer.backend_functions()
    if impl != "backend":
        pytest.skip("backend not importable")
    rng = np.random.default_rng(0)
    for k in range(5):
        img = Image.fromarray(rng.integers(0, 255, (rng.integers(80, 400), rng.integers(80, 600), 3), dtype=np.uint8))
        a1, r1, p1 = letterbox(img, (128, 128))
        a2, r2, p2 = onnx_infer._local_letterbox(img, (128, 128))
        assert np.array_equal(a1, a2) and r1 == r2 and tuple(p1) == tuple(p2)
        out = rng.random((1, 48, 336), dtype=np.float32)
        out[0, :4] *= 128
        d1 = decode(out, 0.5, 0.45, r1, p1, img.size, 44)
        d2 = onnx_infer._local_decode(out, 0.5, 0.45, r1, p1, img.size, 44)
        assert [(c, round(p, 5), tuple(round(v, 3) for v in b)) for c, p, b in d1] == \
               [(c, round(p, 5), tuple(round(v, 3) for v in b)) for c, p, b in d2]


@pytest.mark.parametrize("transpose", [False, True])
def test_onnx_detector_runs_on_a_constant_model(tmp_path: Path, transpose: bool) -> None:
    n = sum((64 // s) ** 2 for s in (8, 16, 32))
    pred = np.zeros((1, 48, n), np.float32)
    pred[0, :4, 7] = [32, 32, 10, 12]
    pred[0, 4 + 1, 7] = 0.8
    if transpose:
        pred = pred.transpose(0, 2, 1)
    det = onnx_infer.OnnxDetector(_constant_model(tmp_path / "c.onnx", pred), threads=1)
    dets = det(Image.new("RGB", (64, 64), "white"))
    assert len(dets) == 1 and dets[0][0] == 1 and abs(dets[0][1] - 0.8) < 1e-6


def test_local_decoder_ignores_nonfinite_predictions() -> None:
    out = np.zeros((1, 48, 3), dtype=np.float32)
    out[0, :4, :] = [[np.nan, 30, 45], [30, 30, 45], [10, 10, 10], [12, 12, 12]]
    out[0, 5] = [0.9, np.inf, 0.8]
    found = onnx_infer._local_decode(out, 0.5, 0.45, 1.0, (0, 0), (64, 64), 44)
    assert len(found) == 1
    assert found[0][2] == (40, 39, 50, 51)


def test_export_refuses_checkpoints_from_outside_runs(tmp_path):
    import export
    outside = tmp_path / "best.pt"
    outside.write_bytes(b"pickle")
    with pytest.raises(SystemExit, match="not under"):
        export.check_checkpoint(outside, allow_external=False)
    export.check_checkpoint(outside, allow_external=True)
    with pytest.raises(SystemExit, match="not found"):
        export.check_checkpoint(tmp_path / "missing.pt", allow_external=True)


def test_verify_onnx_rejects_custom_operator_domains(tmp_path):
    onnx = pytest.importorskip("onnx")
    from onnx import TensorProto, helper
    import export
    node = helper.make_node("Evil", ["images"], ["output0"], domain="com.attacker")
    graph = helper.make_graph([node], "g", [helper.make_tensor_value_info("images", TensorProto.FLOAT, [1, 3, 64, 64])],
                              [helper.make_tensor_value_info("output0", TensorProto.FLOAT, [1, 48, 84])])
    model = helper.make_model(graph, opset_imports=[helper.make_opsetid("", 12), helper.make_opsetid("com.attacker", 1)])
    model.ir_version = 7
    path = tmp_path / "custom.onnx"
    onnx.save(model, str(path))
    with pytest.raises(export.ExportCheckError, match="non-standard"):
        export.verify_onnx(path, 44, 64)
