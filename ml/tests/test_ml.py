import numpy as np
import pytest

from signbridge_ml import features as F
from signbridge_ml.augment import augment_points
from signbridge_ml.datasets import load_local
from signbridge_ml.paths import MODEL_PATH


@pytest.fixture(scope="module")
def local():
    return load_local()


def test_feature_shape(local):
    pts, _ = local
    assert F.extract(pts[0]).shape == (F.FEATURE_DIM,)


def test_features_invariant_to_translation_and_scale(local):
    p = local[0][0]
    moved = p * 0.5 + np.array([0.2, -0.1])
    np.testing.assert_allclose(F.extract(p), F.extract(moved), atol=1e-5)


def test_legacy_roundtrip(local):
    p = local[0][0]
    np.testing.assert_allclose(F.extract(F.legacy(p)), F.extract(p), atol=1e-5)


def test_augmentation_keeps_shape_and_changes_values(local):
    p = local[0][0]
    a = augment_points(p, np.random.default_rng(0))
    assert a.shape == (21, 2) and not np.allclose(a, p)


@pytest.mark.skipif(not MODEL_PATH.exists(), reason="train the model first")
def test_model_predicts_training_samples(local):
    from signbridge_ml.inference import SignModel

    m = SignModel()
    pts, labels = local
    idx = np.random.default_rng(0).choice(len(pts), 200, replace=False)
    acc = np.mean([m.predict(pts[i]).label == labels[i] for i in idx])
    assert acc > 0.95
