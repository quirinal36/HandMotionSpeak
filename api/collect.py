from http.server import BaseHTTPRequestHandler
import json
import os

_supabase = None

def get_supabase():
    global _supabase
    if _supabase is not None:
        return _supabase

    from dotenv import load_dotenv
    load_dotenv()

    url = os.environ.get('VITE_SUPABASE_URL') or os.environ.get('SUPABASE_URL')
    key = os.environ.get('VITE_SUPABASE_ANON_KEY') or os.environ.get('SUPABASE_ANON_KEY')

    if not url or not key:
        return None

    from supabase import create_client
    _supabase = create_client(url, key)
    return _supabase


class handler(BaseHTTPRequestHandler):
    def do_POST(self):
        content_length = int(self.headers.get('Content-Length', 0))
        body = self.rfile.read(content_length)

        try:
            data = json.loads(body)
            landmarks = data.get('landmarks')
            label = data.get('label')

            if not landmarks or len(landmarks) != 63:
                self._respond(400, {'error': 'landmarks must be an array of 63 floats'})
                return

            if not label:
                self._respond(400, {'error': 'label is required'})
                return

            sb = get_supabase()
            if sb is None:
                self._respond(503, {'error': 'Supabase not configured'})
                return

            sb.table('training_data').insert({
                'landmarks': landmarks,
                'label': label,
            }).execute()

            self._respond(200, {'success': True, 'label': label})

        except json.JSONDecodeError:
            self._respond(400, {'error': 'Invalid JSON'})
        except Exception as e:
            self._respond(500, {'error': str(e)})

    def _respond(self, status, data):
        self.send_response(status)
        self.send_header('Content-Type', 'application/json')
        self.end_headers()
        self.wfile.write(json.dumps(data, ensure_ascii=False).encode('utf-8'))
