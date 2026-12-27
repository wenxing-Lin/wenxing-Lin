# 三状态电路的相轨迹与二维投影
2026-12-27 | MATLAB | Matlab_Chaos

画电路相图时，我把三个状态量中的两个拿来作图。平面上那些看起来交叉的线，在第三个方向上还隔着多远？

{{circuit}}

切换到二维投影，再切回三维，拖动图形，从侧面看原来重合的线。二维图只保留了电流和内部状态量，电容电压这个维度被压掉了。两个点即便在画面上重合，也可能处在不同的状态。

可以依次把 L 调到 0.035、0.050、0.060，比较同一时间范围内的二维投影。

## 对照两份画图脚本

[三维脚本](https://github.com/wenxing-Lin/Matlab_Chaos/blob/master/5.系统相图/sanwei_ok.m)里有个容易读错的细节。变量 Y 取第三列，Z 取第二列，最后传给 plot3 的顺序却是 X、Z、Y。直接按列号写会清楚一些。

```matlab
t = 0:0.01:200;
opt = odeset('RelTol', 1e-5, 'AbsTol', 1e-6);
[~, s] = ode45(@wenjie, t, [0.1; 0.1; 0.2], opt);
q = s(500:end, :);
subplot(1,2,1); plot3(q(:,1), q(:,2), q(:,3));
subplot(1,2,2); plot(q(:,1), q(:,3));
```

把这段代码放在 [wenjie.m](https://github.com/wenxing-Lin/Matlab_Chaos/blob/master/5.系统相图/wenjie.m) 所在目录运行。两幅图会共用同一次求解的结果。右图的列选择与[二维脚本](https://github.com/wenxing-Lin/Matlab_Chaos/blob/master/5.系统相图/hundun_ok.m)一致。

## 两个复现细节

- 时间序列从 0 开始，MATLAB 下标从 1 开始，所以第 500 个输出点对应 4.99。这里的 0.01 是输出间隔，求解器还会自行选择内部步长。
- 原始函数把电感 L 赋值为 0.035，行尾注释却写了 20 mH。对照原始脚本时，按可执行代码取 0.035。

网页采用固定步长的四阶 Runge–Kutta 方法，便于即时调整参数。对比时可以观察轨迹的形状和范围，长时间积分后的点位可能与 MATLAB 有差异。
