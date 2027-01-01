"""Local CLI comparison. Python 3.11+. Only use disposable, credential-free environments."""
import argparse
import http.client
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import json
import os
from pathlib import Path
import subprocess
import tempfile
import threading
import time

ROOT = Path(__file__).resolve().parent
PORT = int(os.getenv("PARITY_PORT", "19492"))
URL = f"http://127.0.0.1:{PORT}"
names = {"codex":"Codex","claude":"Claude Code","gemini":"Gemini CLI","opencode":"OpenCode"}


def flatten(parts):
    if isinstance(parts, str):
        return parts
    return "\n".join(p.get("text", "") for p in (parts or []))


def messages(body):
    system = flatten(body.get("system") or body.get("instructions") or
                     body.get("systemInstruction", {}).get("parts"))
    rows = [{"role":"system","content":system}] if system else []
    for msg in body.get("messages") or body.get("input") or body.get("contents") or []:
        content = flatten(msg.get("content") or msg.get("parts"))
        if content:
            role = msg.get("role","user")
            rows.append(dict(role=role if role in ("system","assistant","user") else "system",content=content))
    return rows


class Adapter(BaseHTTPRequestHandler):
    def log_message(self, *_):
        pass

    def send(self, data, sse=False):
        self.send_response(200)
        self.send_header("Content-Type","text/event-stream" if sse else "application/json")
        self.send_header("Connection","close")
        self.end_headers()
        self.wfile.write((data if sse else json.dumps(data)).encode())

    def do_GET(self):
        self.send(dict(data=[dict(id="Qwen",object="model")]))

    def do_POST(self):
        body=json.loads(self.rfile.read(int(self.headers['Content-Length'])))
        rows=messages(body)
        print(self.path.split('?')[0],len(str(rows)),flush=True)
        if 'count_tokens' in self.path:
            return self.send(dict(input_tokens=1024))
        if not any("ParityTicket" in r["content"] for r in rows):
            return self.send_error(400)
        conn=http.client.HTTPConnection('127.0.0.1',19491,timeout=90)
        payload=dict(model="Qwen",messages=rows,seed=42,temperature=0,max_tokens=256)
        if not self.server.pilot:
            grammar=json.loads((ROOT/"../../work/trials/5.json").read_text())["grammar"]
            payload["grammar"]='root ::= '+grammar[grammar.index('"EDIT'):]
        conn.request("POST","/v1/chat/completions",json.dumps(payload),{"Content-Type":"application/json"})
        answer=json.loads(conn.getresponse().read())
        conn.close()
        if 'choices' not in answer:
            print(answer.get("error",{}).get("type"))
            return self.send_error(400)
        text=answer["choices"][0]["message"]["content"]
        self.server.calls.append(answer["usage"]["total_tokens"])
        def event(kind,**fields):
            return 'event: '+kind+'\ndata: '+json.dumps(dict(type=kind,**fields))+'\n\n'
        if 'generatecontent' in self.path.lower():
            result=dict(candidates=[dict(index=0,content=dict(role="model",parts=[dict(text=text)]),finishReason="STOP")])
            if "stream" in self.path:
                return self.send('data: '+json.dumps(result)+'\n\n',True)
            return self.send(result)
        if '/responses' in self.path:
            item=dict(id="msg_local",type="message",role="assistant",content=[])
            response=dict(id="resp_local",object="response",status="in_progress",output=[])
            data=event("response.created",response=response)+event("response.output_item.added",output_index=0,item=item)
            data+=event("response.output_text.delta",item_id=item["id"],output_index=0,content_index=0,delta=text)
            item.update(content=[dict(type="output_text",text=text,annotations=[])],status="completed")
            response.update(status="completed",output=[item])
            return self.send(data+event("response.output_item.done",output_index=0,item=item)+event("response.completed",response=response),True)
        if '/messages' in self.path:
            msg=dict(id="msg_local",type="message",role="assistant",model=body["model"],content=[],stop_reason=None,usage=dict(input_tokens=answer["usage"]["prompt_tokens"],output_tokens=0))
            if not body.get("stream"):
                msg.update(content=[dict(type="text",text=text)],stop_reason="end_turn")
                return self.send(msg)
            return self.send(event("message_start",message=msg)+event("content_block_start",index=0,content_block=dict(type="text",text=""))+event("content_block_delta",index=0,delta=dict(type="text_delta",text=text))+event("content_block_stop",index=0)+event("message_delta",delta=dict(stop_reason="end_turn",stop_sequence=None),usage=dict(output_tokens=answer["usage"]["completion_tokens"]))+event("message_stop"),True)
        if body.get('stream'):
            chunk=dict(id='chatcmpl-local',object='chat.completion.chunk',created=int(time.time()),model="Qwen")
            return self.send(''.join('data: '+json.dumps(dict(chunk,choices=[dict(index=0,delta=d,finish_reason=f)]))+'\n\n' for d,f in [(dict(role="assistant",content=text),None),({},"stop")])+'data: [DONE]\n\n',True)
        self.send(answer)


def trial(key, prompt, output):
    with tempfile.TemporaryDirectory() as temp:
        env=dict(HOME=temp,PATH=os.environ['PATH'],TERM="dumb",NO_COLOR="1",CI="true",
                 CODEX_HOME=temp,ANTHROPIC_BASE_URL=URL,ANTHROPIC_API_KEY="local",
                 CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC="1",GEMINI_API_KEY="local",
                 GOOGLE_GEMINI_BASE_URL=URL,OPENCODE_DISABLE_MODELS_FETCH="true",
                 OPENCODE_DISABLE_AUTOUPDATE="true",OPENCODE_CONFIG_CONTENT=json.dumps({
                    "permission":"deny","provider":{"local":{"npm":"@ai-sdk/openai-compatible",
                    "options":{"baseURL":URL+"/v1","apiKey":"local"},"models":{"Qwen":{"name":"Qwen","limit":{"context":16384,"output":256}}}}}}))
        if key=="gemini":
            (Path(temp)/".gemini").mkdir()
            (Path(temp)/".gemini/settings.json").write_text(json.dumps({"security":{"auth":{"selectedType":"gemini-api-key"}},"general":{"enableAutoUpdate":False}}))
        flags={
            "codex":["exec","--ephemeral","--skip-git-repo-check","--sandbox","read-only","-m","Qwen",
                     "-c",'model_provider="parity"','-c','model_providers.parity={name="Parity",base_url="'+URL+'/v1",wire_api="responses"}',prompt],
            "claude":["--bare","--tools","","--model","Qwen","-p",prompt],
            "gemini":["--skip-trust","-m","gemini-2.5-flash","-p",prompt],
            "opencode":["run","-m","local/Qwen",prompt]}
        version=subprocess.check_output([key,"--version"],env=env,cwd=temp,text=True,timeout=20).strip().splitlines()[-1]
        server=ThreadingHTTPServer(("127.0.0.1",PORT),Adapter)
        server.calls=[]
        server.pilot=args.pilot
        threading.Thread(target=server.serve_forever,daemon=True).start()
        start=time.monotonic()
        try:
            run=subprocess.run([key,*flags[key]],env=env,cwd=temp,capture_output=True,text=True,timeout=110)
            elapsed=round((time.monotonic()-start)*1000)
            print(key,version,run.returncode,run.stderr[-300:],run.stdout[:240])
            if run.returncode or not server.calls:
                raise RuntimeError("CLI unavailable")
            with output.open("x") as stream:
                json.dump(dict(agent=names[key],version=version,durationMs=elapsed,tokens=server.calls,
                               response=run.stdout.strip()),stream,indent=2)
        finally:
            server.shutdown()
            server.server_close()


if __name__=="__main__":
    parser=argparse.ArgumentParser()
    parser.add_argument("--pilot",action="store_true")
    parser.add_argument("agent",choices=names)
    parser.add_argument("output",type=Path)
    args=parser.parse_args()
    trial(args.agent,(ROOT/"ticket.txt").read_text(),args.output)
