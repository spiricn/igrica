"""Train the glyph classifier and export it for the browser. Usage: python train.py"""
import json, os, sys
import numpy as np, torch, torch.nn as nn, torch.nn.functional as F
from common import CLASSES

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "..", "..", "public", "glyph-model")
EPOCHS = int(os.environ.get("EPOCHS", 12))
torch.manual_seed(0)
torch.set_num_threads(6)


class Net(nn.Module):
    def __init__(self):
        super().__init__()
        self.c1, self.c2, self.c3 = nn.Conv2d(1, 24, 3, padding=1), nn.Conv2d(24, 48, 3, padding=1), nn.Conv2d(48, 64, 3, padding=1)
        self.f1, self.f2 = nn.Linear(64 * 3 * 3, 128), nn.Linear(128, len(CLASSES))
        self.drop = nn.Dropout(0.3)

    def forward(self, x):
        for c in (self.c1, self.c2, self.c3): x = F.max_pool2d(F.relu(c(x)), 2)
        return self.f2(self.drop(F.relu(self.f1(self.drop(x.flatten(1))))))


def evaluate(net, x, y, tag):
    """Accuracy with the answer restricted to the same kind (letters vs digits), as in the app."""
    net.eval()
    with torch.no_grad(): logits = torch.cat([net(x[i:i + 2000]) for i in range(0, len(x), 2000)])
    out = {}
    for name, lo, hi in (("letters", 0, 30), ("digits", 30, 40)):
        m = (y >= lo) & (y < hi)
        if not m.any(): continue
        l, t = logits[m][:, lo:hi], y[m] - lo
        rank = (l > l.gather(1, t[:, None])).sum(1)
        per = [float((rank[t == c] == 0).float().mean()) for c in range(hi - lo) if (t == c).any()]
        cls = [CLASSES[lo + c] for c in range(hi - lo) if (t == c).any()]
        worst = sorted(zip(per, cls))[:6]
        out[name] = {"n": int(m.sum()), "top1": round(float((rank == 0).float().mean()), 4), "top2": round(float((rank < 2).float().mean()), 4), "top3": round(float((rank < 3).float().mean()), 4), "worst": [f"{c} {p:.2f}" for p, c in worst]}
    print(tag, json.dumps(out, ensure_ascii=False))
    return out


def main():
    d = np.load(os.path.join(HERE, "data", "dataset.npz"))
    t = lambda a: torch.from_numpy(a).float().div(255).unsqueeze(1)
    xtr, ytr = t(d["xtr"]), torch.from_numpy(d["ytr"]).long()
    sets = {"real": (t(d["xr"]), torch.from_numpy(d["yr"]).long()), "fonts": (t(d["xf"]), torch.from_numpy(d["yf"]).long())}
    net = Net(); opt = torch.optim.AdamW(net.parameters(), 2e-3, weight_decay=1e-4)
    steps = EPOCHS * (len(xtr) // 256); sched = torch.optim.lr_scheduler.OneCycleLR(opt, 4e-3, total_steps=steps)
    for ep in range(EPOCHS):
        net.train(); perm = torch.randperm(len(xtr)); tot = 0.0
        for i in range(0, len(xtr) - 255, 256):
            b = perm[i:i + 256]
            loss = F.cross_entropy(net(xtr[b]), ytr[b], label_smoothing=0.05)
            opt.zero_grad(); loss.backward(); opt.step(); sched.step(); tot += loss.item()
        print(f"epoch {ep + 1} loss {tot / (len(xtr) // 256):.3f}", flush=True)
    report = {k: evaluate(net, x, y, k) for k, (x, y) in sets.items()}

    os.makedirs(OUT, exist_ok=True)
    net.eval(); layers, blob, off = [], [], 0
    for name, p in net.state_dict().items():
        a = p.numpy().astype("<f4"); layers.append({"name": name, "shape": list(a.shape), "offset": off}); blob.append(a.tobytes()); off += a.size
    open(os.path.join(OUT, "weights.bin"), "wb").write(b"".join(blob))
    x0 = sets["real"][0][:1]
    with torch.no_grad(): l0 = net(x0)[0]
    json.dump({"classes": CLASSES, "layers": layers, "report": report,
               "parity": {"input": [round(float(v), 4) for v in x0.flatten()], "logits": [round(float(v), 4) for v in l0]}},
              open(os.path.join(OUT, "model.json"), "w"), ensure_ascii=False)
    print("params", off, "bytes", off * 4)


if __name__ == "__main__":
    main()
