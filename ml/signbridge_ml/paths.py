from pathlib import Path

ML_DIR = Path(__file__).resolve().parent.parent
DATA_DIR = ML_DIR / "data"
RAW_IMAGES_DIR = DATA_DIR / "raw"           # images from collect.py: raw/<label>/<n>.jpg
LOCAL_DATASET = DATA_DIR / "data.pickle"    # landmarks from build_dataset.py
EXTERNAL_DIR = DATA_DIR / "external"        # downloaded public datasets (git-ignored)
MODELS_DIR = ML_DIR / "models"
MODEL_PATH = MODELS_DIR / "model.joblib"
REPORTS_DIR = ML_DIR / "reports"
SIGN_IMAGES_DIR = ML_DIR / "sign_imgs"
