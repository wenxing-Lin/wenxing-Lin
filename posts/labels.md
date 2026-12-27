# ResNet-18 微调时的 BatchNorm 运行统计量
2026-12-27 | PyTorch | Diabetic-Retinopathy-Testing

眼底图像分类的训练 Notebook 里，优化器只拿到了最后一层的参数。再打开训练循环，会看到模型整体仍然进入了训练模式。

## 参数更新和运行状态

[训练脚本](https://github.com/wenxing-Lin/Diabetic-Retinopathy-Testing/blob/main/【2】Training_process.ipynb) 把分类头换成一个与类别数匹配的线性层，并把它的参数传给 Adam。

```python
model.fc = nn.Linear(model.fc.in_features, n_class)
optimizer = optim.Adam(model.fc.parameters())
```

这能控制 Adam 更新哪些权重。骨干网络里的 BatchNorm 还会保存运行均值和方差。在训练模式下，即使这些层的参数没有交给优化器，一次前向传播也可能改变这些统计量。

## 做一个单批次对照

取同一个批次，在训练模式和评估模式下分别执行下面的检查。用模型副本做实验，避免改变原有训练的状态。

```python
from copy import deepcopy
import torch

for training in (True, False):
    probe = deepcopy(model).train(training)
    before = probe.bn1.running_mean.clone()
    with torch.no_grad():
        probe(images.to(probe.fc.weight.device))
    delta = (probe.bn1.running_mean - before).abs().max()
    print(training, delta.item())
    del probe
```

如果实验要求固定整个特征提取器，可以在替换分类头前用 `model.requires_grad_(False)`，再创建新的全连接层。每轮训练开始时调用 `model.eval()` 和 `model.fc.train()`，保留分类头的梯度计算。若希望让统计量适应新数据，则可以保留训练模式，在实验记录里写清楚这项选择。

## 别丢掉标签顺序

仓库里的 `labels_to_idx.npy` 来自训练集的 `class_to_idx`，另一份 `idx_to_labels.npy` 是反向映射。换分类头时检查类别数量，导出模型时还要把类别顺序一起保存。两个模型的输出维度相同，索引所对应的类别仍可能不同。

[PyTorch 的 BatchNorm2d 文档](https://docs.pytorch.org/docs/stable/generated/torch.nn.modules.batchnorm.BatchNorm2d.html) · [训练模式与梯度记录](https://docs.pytorch.org/docs/stable/notes/autograd.html#evaluation-mode-nn-module-eval)
