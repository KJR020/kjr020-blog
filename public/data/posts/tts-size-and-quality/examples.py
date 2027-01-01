"""Run the six examples in the article on CPU. Requires only PyTorch."""

import struct

import torch
from torch.nn import functional as F

durations = torch.tensor([2, 0, 3])
ends = durations.cumsum(0)  # [2, 2, 5]
frames = torch.arange(durations.sum())
owner = torch.searchsorted(ends, frames, right=True)
assert owner.tolist() == [0, 0, 2, 2, 2]

teacher = torch.tensor([-0.01, -5.0])
student = torch.tensor([0.3, 0.3], requires_grad=True)
target = torch.sigmoid(2 * teacher)
weight = 1 + 2 * torch.exp(-teacher.abs())
error = F.binary_cross_entropy_with_logits(2 * student, target, reduction="none")
loss = (weight * error).sum() / weight.sum()
loss.backward()
print(target.tolist(), weight.tolist())

torch.manual_seed(0)
projection = torch.nn.Linear(64, 192)
hidden = torch.randn(1, 3, 64, requires_grad=True)
reference = torch.randn(1, 3, 192)
keep = torch.tensor([[True, True, False]])

mapped = projection(F.layer_norm(hidden, (64,)))
distance = (mapped - reference).square().mean(-1)
guide = (distance * keep).sum() / keep.sum()
guide.backward()
assert hidden.grad[0, :2].abs().sum() > 0
assert hidden.grad[0, 2].abs().sum() == 0

w = torch.tensor(
    [
        0.081503,
        0.269056,
        -0.187394,
        -0.147723,
        0.133772,
        0.209563,
        0.265812,
        -0.042365,
        -0.143182,
        0.123441,
        0.059186,
        -0.197306,
        -0.025173,
        0.335961,
        -0.430560,
        -0.302816,
        0.160393,
        -0.136960,
        -0.056705,
        -0.134249,
        -0.054812,
        -0.008893,
        0.206677,
        -0.201552,
        -0.230386,
        -0.205206,
        -0.119161,
        -0.011201,
        -0.255303,
        0.072945,
        -0.197912,
        -0.288187,
    ],
    requires_grad=True,
)

x = w.detach()
lo, hi = torch.aminmax(x)
m = lo.half().float()
d = ((hi - lo) / 15).half().float()
q = ((x - m) / d.clamp_min(1e-8)).round().clamp(0, 15)
restored = m + d * q

codes = q.byte()
packed = codes[:16] | (codes[16:] << 4)
block = struct.pack("<ee", d, m) + bytes(packed.tolist())
assert block.hex() == "8a2ae4b6ca6e75667b8dce48464b6a8538af5033"

alpha = 1.0
used = (w - w.detach()) + torch.lerp(w.detach(), restored, alpha)
assert torch.equal(used, restored)

used.sum().backward()
assert torch.equal(w.grad, torch.ones_like(w))

layer = torch.nn.Linear(32, 1, bias=False)
with torch.no_grad():
    layer.weight.copy_(w.view(1, 32))

p = layer.weight
q_weight = (p - p.detach()) + restored.view_as(p)
inputs = torch.eye(32)
output = torch.func.functional_call(layer, {"weight": q_weight}, (inputs,))
assert torch.equal(output.flatten(), restored)
assert torch.equal(layer.weight.flatten(), w)
output.sum().backward()
assert torch.equal(layer.weight.grad, torch.ones_like(p))

print("Q4_1", block.hex(), len(block), "bytes")
