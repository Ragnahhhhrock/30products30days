import http.server, sys, os, functools
root, port, patchfile = sys.argv[1], int(sys.argv[2]), sys.argv[3] if len(sys.argv) > 3 else None
patches = []
if patchfile:
    exec(open(patchfile).read())  # defines patches = [(path, old, new), ...]
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
    def do_GET(self):
        p = self.path.split('?')[0]
        if p.endswith('/'): p += 'index.html'
        for (pp, old, new) in patches:
            if pp == p:
                s = open(os.path.join(root, p.lstrip('/')), encoding='utf-8').read()
                for (pp2, o2, n2) in patches:
                    if pp2 == p:
                        assert o2 in s, o2; s = s.replace(o2, n2, 1)
                b = s.encode(); self.send_response(200)
                self.send_header('Content-Type', 'text/html' if p.endswith('html') else 'application/javascript')
                self.send_header('Content-Length', len(b)); self.end_headers(); self.wfile.write(b); return
        return super().do_GET()
http.server.ThreadingHTTPServer(('127.0.0.1', port), functools.partial(H, directory=root)).serve_forever()
