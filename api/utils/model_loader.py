import os
import numpy as np

KSL_LABELS = [
    'ㄱ','ㄴ','ㄷ','ㄹ','ㅁ','ㅂ','ㅅ','ㅇ','ㅈ','ㅊ','ㅋ','ㅌ','ㅍ','ㅎ',
    'ㅏ','ㅑ','ㅓ','ㅕ','ㅗ','ㅛ','ㅜ','ㅠ','ㅡ','ㅣ',
]

_session = None

def get_model():
    global _session
    if _session is not None:
        return _session

    model_path = os.path.join(os.path.dirname(__file__), '..', 'models', 'ksl_model.onnx')
    if not os.path.exists(model_path):
        return None

    import onnxruntime as ort
    _session = ort.InferenceSession(model_path)
    return _session


def predict(landmarks):
    session = get_model()
    if session is None:
        return None, 0.0

    input_name = session.get_inputs()[0].name
    input_data = np.array([landmarks], dtype=np.float32)

    outputs = session.run(None, {input_name: input_data})

    # outputs[0] = predicted labels, outputs[1] = probabilities (for classifiers)
    if len(outputs) > 1:
        probabilities = outputs[1][0]
        # probabilities is a dict of {label_index: probability} for sklearn RF
        if isinstance(probabilities, dict):
            best_idx = max(probabilities, key=probabilities.get)
            confidence = probabilities[best_idx]
        else:
            best_idx = int(np.argmax(probabilities))
            confidence = float(probabilities[best_idx])
    else:
        best_idx = int(outputs[0][0])
        confidence = 1.0

    label = KSL_LABELS[best_idx] if best_idx < len(KSL_LABELS) else '?'
    return label, confidence
