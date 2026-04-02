"""
KSL Fingerspelling Model Training Script

Usage:
  pip install -r scripts/requirements.txt
  python scripts/train_model.py

Fetches training data from Supabase, trains a RandomForest classifier,
and exports the model to ONNX format for Vercel deployment.
"""

import os
import sys
import numpy as np
import pandas as pd
from dotenv import load_dotenv

load_dotenv()

KSL_LABELS = [
    'ㄱ','ㄴ','ㄷ','ㄹ','ㅁ','ㅂ','ㅅ','ㅇ','ㅈ','ㅊ','ㅋ','ㅌ','ㅍ','ㅎ',
    'ㅏ','ㅑ','ㅓ','ㅕ','ㅗ','ㅛ','ㅜ','ㅠ','ㅡ','ㅣ',
]

LABEL_TO_IDX = {label: idx for idx, label in enumerate(KSL_LABELS)}
MODEL_OUTPUT_PATH = os.path.join(os.path.dirname(__file__), '..', 'api', 'models', 'ksl_model.onnx')


def fetch_from_supabase():
    """Fetch training data from Supabase."""
    url = os.environ.get('VITE_SUPABASE_URL') or os.environ.get('SUPABASE_URL')
    key = os.environ.get('VITE_SUPABASE_ANON_KEY') or os.environ.get('SUPABASE_ANON_KEY')

    if not url or not key:
        print("Supabase credentials not found in .env")
        return None

    from supabase import create_client
    sb = create_client(url, key)

    result = sb.table('training_data').select('landmarks, label').execute()
    if not result.data:
        print("No training data found in Supabase")
        return None

    rows = []
    for row in result.data:
        lm = row['landmarks']
        label = row['label']
        if label in LABEL_TO_IDX and len(lm) == 63:
            rows.append(lm + [LABEL_TO_IDX[label]])

    cols = [f'f{i}' for i in range(63)] + ['label_idx']
    return pd.DataFrame(rows, columns=cols)


def load_from_csv(path):
    """Load training data from a local CSV file."""
    df = pd.read_csv(path)
    if 'label' in df.columns:
        df['label_idx'] = df['label'].map(LABEL_TO_IDX)
        df = df.drop(columns=['label'])
    return df


def train_and_export(df):
    """Train RandomForest and export to ONNX."""
    from sklearn.ensemble import RandomForestClassifier
    from sklearn.model_selection import train_test_split
    from sklearn.metrics import classification_report
    from skl2onnx import convert_sklearn
    from skl2onnx.common.data_types import FloatTensorType

    X = df[[f'f{i}' for i in range(63)]].values.astype(np.float32)
    y = df['label_idx'].values.astype(int)

    print(f"\nDataset: {len(X)} samples, {len(set(y))} classes")
    print(f"Samples per class:")
    for idx in sorted(set(y)):
        count = (y == idx).sum()
        label = KSL_LABELS[idx] if idx < len(KSL_LABELS) else '?'
        print(f"  {label}: {count}")

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42, stratify=y
    )

    print(f"\nTraining set: {len(X_train)}, Test set: {len(X_test)}")

    clf = RandomForestClassifier(
        n_estimators=100,
        max_depth=20,
        random_state=42,
        n_jobs=-1,
    )
    clf.fit(X_train, y_train)

    y_pred = clf.predict(X_test)
    target_names = [KSL_LABELS[i] for i in sorted(set(y))]
    print("\nClassification Report:")
    print(classification_report(y_test, y_pred, target_names=target_names))

    accuracy = (y_pred == y_test).mean()
    print(f"Overall Accuracy: {accuracy:.4f}")

    # Export to ONNX
    initial_type = [('float_input', FloatTensorType([None, 63]))]
    onnx_model = convert_sklearn(
        clf, initial_types=initial_type,
        options={id(clf): {'zipmap': False}},
    )

    os.makedirs(os.path.dirname(MODEL_OUTPUT_PATH), exist_ok=True)
    with open(MODEL_OUTPUT_PATH, 'wb') as f:
        f.write(onnx_model.SerializeToString())

    print(f"\nModel saved to: {MODEL_OUTPUT_PATH}")
    print(f"Model size: {os.path.getsize(MODEL_OUTPUT_PATH) / 1024:.1f} KB")


def main():
    csv_path = sys.argv[1] if len(sys.argv) > 1 else None

    if csv_path:
        print(f"Loading data from CSV: {csv_path}")
        df = load_from_csv(csv_path)
    else:
        print("Fetching data from Supabase...")
        df = fetch_from_supabase()

    if df is None or len(df) == 0:
        print("\nNo data available. Use the Data Collector in the web app to gather samples,")
        print("or provide a CSV file: python scripts/train_model.py data.csv")
        sys.exit(1)

    if len(df) < 50:
        print(f"\nWarning: Only {len(df)} samples. Recommend at least 50 per class for good accuracy.")

    train_and_export(df)


if __name__ == '__main__':
    main()
