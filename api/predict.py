from http.server import BaseHTTPRequestHandler
import json
import os
import sys

# Add api/ to path so utils can be imported in Vercel
sys.path.insert(0, os.path.dirname(__file__))
from utils.model_loader import predict


class handler(BaseHTTPRequestHandler):
    def do_POST(self):
        content_length = int(self.headers.get('Content-Length', 0))
        body = self.rfile.read(content_length)

        try:
            data = json.loads(body)
            landmarks = data.get('landmarks')

            if not landmarks or len(landmarks) != 63:
                self._respond(400, {'error': 'landmarks must be an array of 63 floats'})
                return

            label, confidence = predict(landmarks)

            if label is None:
                self._respond(503, {
                    'error': 'Model not loaded. Collect training data and train the model first.',
                })
                return

            self._respond(200, {
                'prediction': label,
                'confidence': round(confidence, 4),
            })

        except json.JSONDecodeError:
            self._respond(400, {'error': 'Invalid JSON'})
        except Exception as e:
            self._respond(500, {'error': str(e)})

    def _respond(self, status, data):
        self.send_response(status)
        self.send_header('Content-Type', 'application/json')
        self.end_headers()
        self.wfile.write(json.dumps(data, ensure_ascii=False).encode('utf-8'))
