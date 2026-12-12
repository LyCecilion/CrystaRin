---
title: 从零开始的数据结构 Chapter 7 · 图
published: 2026-11-06
updated: 2026-12-11
description: 场馆之间怎样换乘最省时间？要让所有场馆都连通，怎样修路最省钱？从接驳路线认识图的存储与遍历，分清最短路径和最小生成树，再看拓扑排序与关键路径。
tags:
  - 数据结构
  - 图论
  - 最小生成树
  - 最短路径
  - 拓扑排序
category: 数据结构
---

<!-- markdownlint-disable MD024 -->

> [!NOTE]
>
> 该文章的初稿由 GPT-6.2 Sol 和 SWE 2.1 基于西安电子科技大学人工智能专业在《数据结构》课程使用的原始讲义做改写，修正了讲义中的错误、统一与规范了讲义中的记号和代码。GPT-6.3 Astra 基于此做了适合阅读的改写。零音完成了该文章的审核并修改了部分措辞。

运动会要在几个场馆之间开通接驳车。我们从体育馆出发，可以直达游泳馆，也可以先到田径场，再换车去游泳馆。

如果像上一章那样，把体育馆画在树根的位置，游泳馆该画在哪里呢？把它画成体育馆的孩子，就看不出田径场也有车去游泳馆。两处各画一个，又得另外说明，两个名字指的是同一座场馆。

我们不妨让每座场馆只在纸上出现一次，哪两个场馆之间有直达车，就把它们连起来。这就画出了一张**图**。一个点可以有多个前驱，沿着连线走，也可能绕回原处。

拿着这张图，司机想知道怎样走访所有场馆，乘客想知道怎样走最省时，学校则想知道保留哪些线路就能以最低的总费用让各馆互通。我们会看到，这三个问题要用到同一张图上的不同信息。到了章末，我们还会把连线换成「先做完哪件事，才能开始下一件事」，用图来安排工程进度。

## 图的基本概念

### 顶点、边与方向

假设场馆的编号是 $1,2,3,4$。从 $1$ 有车直达 $2$，要不要再记一笔从 $2$ 到 $1$ 的车？这取决于线路是不是双向的。

![同一组顶点上的有向图与无向图](./data-structure-07-graph/graph-types.png)

看左图，从 $1$ 沿箭头能到 $2$，站在 $2$ 却不能沿着这条线回到 $1$。在这样的**有向图**中，一条有方向的边叫作一条**弧**。箭头从**弧尾**指向**弧头**，所以我们按出发、到达的次序写成 $(1,2)$。反向的 $(2,1)$ 是另一条弧，图中没有画它。

再看右图，$1$ 和 $2$ 之间没有箭头。在这样的**无向图**中，$\{1,2\}$ 和 $\{2,1\}$ 指的是同一条边。我们可以从任一端走到另一端，数边时却只数一次。

把场馆画成的点称为**顶点**，表示直达关系的线称为**边**。把所有顶点收在有限非空的**顶点集** $V$ 里，把所有边收在**边集** $E$ 里，就可以把图写成 $G=(V,E)$。记顶点数为 $n=|V|$，边数为 $m=|E|$。即使今天所有线路都停运，场馆也还在，所以 $E$ 可以为空。

本章只记录不同场馆间有没有直达车，不区分同一路线上的不同班次。这样的**简单图**不含连接顶点自身的**自环**，也没有端点相同的**重边**。有向图还要看方向，同时有去程和回程并不算重边。

### 顶点的度、入度与出度

右图的 $1$ 与 $2,3,4$ 都直接相连，我们说它和这三个顶点**邻接**。边 $\{1,2\}$ 的两个端点是 $1,2$，我们说这条边和这两个顶点**关联**。数一数与 $1$ 关联的边，共有三条，这个数就是顶点 $1$ 的**度**。换到左图，还可以把到达和出发分开数。

| 易混淆点 | 无向图 | 有向图 |
| --- | --- | --- |
| 边的表示 | 无序对 $\{u,v\}$ | 有序对 $(u,v)$，又称**弧** |
| 邻接 | $u$ 与 $v$ 互为**邻接点** | $(u,v)$ 使 $v$ 成为 $u$ 的出邻接点、$u$ 成为 $v$ 的入邻接点 |
| 顶点的度 | **度** $\deg(v)$ 为关联边数 | **入度** $\deg^-(v)$ 数以 $v$ 为弧头的弧，**出度** $\deg^+(v)$ 数以 $v$ 为弧尾的弧；总度为两者之和 |
| 简单图最多边数 | $n(n-1)/2$ | $n(n-1)$ |

例如，另取四条弧 $0\to1,\ 0\to2,\ 2\to1,\ 1\to0$。把手指放在 $0$ 上，沿箭头能直接走到 $1,2$，所以出度是 $2$。反过来找指向 $0$ 的箭头，只有来自 $1$ 的一支，入度就是 $1$。同样数一遍，顶点 $1$ 的出度为 $1$、入度为 $2$。

如果我们把所有顶点的入度加起来，每条弧都会在它的弧头处被数到一次。改为加出度，每条弧又恰好在弧尾处被数到一次，所以

$$
\sum_{v\in V}\deg^-(v)=\sum_{v\in V}\deg^+(v)=m.
$$

无向边在每个端点各计一次，故 $\sum_v\deg(v)=2m$；有向图的总度和也等于 $2m$。

再来推一遍表里的边数上限。每个顶点最多向其余 $n-1$ 个顶点各发出一条弧，合起来就是 $n(n-1)$ 条。无向图若也这样数，$\{1,2\}$ 会从 $1$ 数一次，又从 $2$ 数一次，所以还要除以 $2$。

达到上限的简单图叫作**完全图**。在有向完全图中，任意两个不同顶点之间都有方向相反的两条弧。另一个极端是一个顶点连一条关联边也没有，我们称它为**孤立顶点**。

本章实现将顶点编号为 $0,\ldots,n-1$；图中也可能标成 $1,\ldots,n$，例如后面的工程调整思考题。这只是标法不同。

### 路径、回路与带权图

现在把四个场馆编号为 $0,1,2,3$，双向线路是 $\{0,1\},\{1,3\},\{3,2\},\{2,0\}$。我们可以按 $0,1,3,2$ 的次序把它们画在四边形的四个角上。虽然 $0$ 和 $3$ 不邻接，从 $0$ 出发却能经 $1$ 到达 $3$，也能经 $2$ 到达 $3$。

把沿途顶点依次写下来，就得到了 $0,1,3$ 和 $0,2,3$。本章沿用课程的宽义说法，只要序列中相邻的每两项之间都有一条能沿行进方向走的边，这个序列就是一条**路径**。若顶点互不重复，称为**简单路径**。原地不动也算一种走法：只写下 $0$，就得到了一条长度为零的路径。

首尾相同的路径称为**回路**。至少经过一条边、除首尾外顶点互异且不重复使用边的回路称为**简单环**（简单回路）。下面仍以这张无向图为例，对比简单路径、一般回路和简单环。

| 易混淆点 | 例子 | 判别依据 |
| --- | --- | --- |
| 简单路径 | $0,1,3,2$ | 顶点不重复 |
| 回路，但不是简单环 | $0,1,0$ | 首尾相同，边有重复 |
| 简单环 | $0,1,3,2,0$ | 首尾相同，边无重复，也没有其他重复顶点 |

在无向图中，$0,1,0$ 虽然回到了起点，但来回走的是同一条边 $\{0,1\}$，所以不是简单环。简单无向图没有自环，也没有连接同一对顶点的第二条边，因此简单环至少有三条边。简单有向图则不同：$0\to1$ 与 $1\to0$ 是两条不同的弧，可以构成一个有向二环。

两条路线都要坐两段车，是不是坐哪条都一样？如果只关心经过多少条边，两条路线的**路径长度**确实都是 $2$，这就是无权图的计法。若关心行车时间，我们还得把每段车要坐多久写在边上。

附在边上的量值叫作**权**，每条边都有权的图叫作**带权图**（课件也称**网络**）。这时我们把沿途边权之和当作路径长度。例如，从 $0$ 经 $1$ 到 $3$，两段分别要 $4$ 分钟和 $7$ 分钟，这条路径就长 $11$ 分钟。时间不能为负，但权也可以表示收支等别的量。能不能取零或负数，还要看具体问题和算法。

### 子图、连通与强连通

假如只印一张供 $0,1,2$ 三个场馆使用的小地图，删掉 $3$ 时，还得把通往 $3$ 的两条线一起擦掉。像这样从原图中选出一些顶点和边，保证每条选中的边两端都在，就得到了原图的一个**子图**。

若要求小地图上画全这三个场馆间原有的线路，$\{0,1\}$ 和 $\{0,2\}$ 就都不能漏。这种由选定的顶点唯一决定、保留它们之间全部原有边的子图叫作**诱导子图**。只画 $\{0,1\}$ 仍是子图，但不再是这三个顶点的诱导子图。

现在保留四个场馆，只停掉通往 $3$ 的两条线。$1$ 和 $2$ 仍可经 $0$ 往来，$3$ 却只能单独待着。按「能否互相到达」来分组，就把这张图分成了两块。若线路有方向，我们还得分别检查去程和回程。

| 易混淆点 | 对顶点的要求 | 对整组顶点的要求 |
| --- | --- | --- |
| 无向**连通** | 两点之间存在路径 | 图中任意两点连通，则图为**连通图**；不能再扩大的连通子图叫**连通分量** |
| 有向**可达** | 沿箭头从 $u$ 能到 $v$，反向未必成立 | 若任意两点都互相可达，则图**强连通**；不能再扩大的强连通子图叫**强连通分量** |

再试一张只有无向边 $0$–$1$ 和 $1$–$2$ 的图，仍保留孤立顶点 $3$。$\{0,1\}$ 内部连通，却不能算一个分量，因为还可以把 $2$ 接进来。反倒是只含 $3$ 的子图，已经没法再扩大了：$3$ 到自身有零长度路径，却到不了其他顶点。

所以两个连通分量的顶点集分别是 $\{0,1,2\}$ 和 $\{3\}$。这里说的**极大**是不能再扩大，不要求顶点数最多。非空连通图恰有一个连通分量，就是它自己。

若把两条边改成 $0\to1\to2$，我们从 $0$ 仍能走遍前三个点，但谁也回不到前一个点。这一次四个顶点各自构成一个强连通分量。后面做拓扑排序时，我们还会用到这种分组。

## 图的存储结构

### 邻接矩阵与邻接表

一位乘客已经想好了起点和终点，问「从 $0$ 到 $3$ 有没有直达车？」另一位只知道自己在 $0$，想看看「这里的直达车都开往哪里？」我们试着为他们各做一张表。

第一张表把出发地写在行首，目的地写在列头。查直达车时，找到第 $0$ 行、第 $3$ 列交叉的那个格子就行。这就是**邻接矩阵**。有向图中沿第 $u$ 行读到的是 $u$ 的出边，沿第 $u$ 列读到的是它的入边。无向图中两个方向的答案相同，所以矩阵关于主对角线对称。

无权图可以用 $1$ 表示有边、$0$ 表示无边。带权图如果直接把车费填进去，免费的线路也要填 $0$。这时若再用 $0$ 表示无边，免费的车就从表里消失了。本章用 $\infty$（`GRAPH_INF`）表示无边。对角线问的是「有没有一条边从自己连回自己」，简单图没有自环，因此也填 $\infty$。

第二张表在每个场馆名下只列出能直达的地方。这就是**邻接表**：按顶点编号找到表头，再沿一条链逐个读出邻接点。有向图通常按出发地列**出边表**，每条弧记一次。若按目的地列出发地，就得到**逆邻接表**，也叫入边表。

无向边 $\{0,1\}$ 虽然只有一条，乘客却可能从任一端上车。普通无向邻接表要在 $0$ 的链上记下 $1$，还要在 $1$ 的链上记下 $0$。

![同一无向图的邻接矩阵和邻接表](./data-structure-07-graph/graph-storage.png)

看图中的顶点 $3$。在矩阵中，我们得从第 $3$ 行开头一直查到末尾，才能确信没有漏掉三个邻接点中的任何一个。换成邻接表，从编号为 $3$ 的表头出发，读完三个记录就结束了。再看 $5$，矩阵中整行都没有有效格，而邻接表只要看一眼空表头就知道了。

固定顶点编号和记法，矩阵的内容也就确定了。邻接表却可以先写 $1$ 再写 $2$，也可以反过来写。两张表表示同一张图，但下一节沿链走访场馆时，我们可能因此先到不同的地方。

如果有 $100$ 个顶点，矩阵就有 $10\,000$ 格。只有 $100$ 条无向边时，其中仅 $200$ 格记录了边；有 $4\,000$ 条无向边时，就有 $8\,000$ 格派上用场。通常把边数与顶点数同量级的图称为**稀疏图**，把边数接近 $n^2$ 量级的图称为**稠密图**，两者没有通用的分界线。稀疏图用邻接表可以少查许多空格，稠密图用矩阵则较少浪费空间。

除了按编号建图和查询，还常常需要按顶点值寻找编号、增删边和删除顶点。删除一个场馆时，别忘了其他场馆的线路表里也可能写着它。

### 接口约定

| 主题 | 约定 |
| --- | --- |
| 输入数组与所有权 | 调用者提供目标对象和含 `edge_count` 项的输入数组，两者不重叠；零条边时输入数组可传 `NULL`。目标对象内嵌数组，无须销毁，不保存指向输入数组的指针。 |
| 顶点编号与权值类型 | `GraphEdge` 的 `from`、`to` 都是从 $0$ 起的顶点编号。无权输入把每条边的 `weight` 赋为 `1`。示例要求 `int` 的取值范围不超过 32 位有符号整数；路径长度、总权和工期等累计量使用 `int64_t`。 |
| 顶点数与零顶点输入 | 四种建图函数都接受 $0\le n\le$ `GRAPH_CAPACITY`。实现额外接受零顶点输入，便于构造和遍历；涉及连通性、生成树等结论时，仍按非空图讨论。 |
| 重边检查与容量 | 建图前用一个 64 位掩码记录每个顶点已见过的邻接点，以检查重边。因此顶点容量不超过 $64$，本章的 `GRAPH_CAPACITY` 为 $32$。 |
| 拒绝的输入 | 拒绝超出范围的顶点数、为负或超过简单图上限的边数，以及越界端点、自环和重边。无向边只输入一次；交换端点后输入同一条边也算重复。 |
| 失败时目标对象不变 | 建图函数返回 `false` 时，目标对象保持不变。 |
| 内部表示与链顺序 | 只可访问有效编号对应的项和已写入的记录。矩阵用 `GRAPH_INF` 表示缺边；`GraphList` 用 `-1` 表示没有记录或链结束。邻接链按输入顺序排列。 |
| 按顶点值定位编号 | 已知顶点编号，不等于已知顶点携带的值后再查编号。未建索引时，后者需要扫描顶点表；本文从已编号的边序列建图，不负责查找编号。 |
| 删除顶点 | 若支持删除顶点，必须一并处理与该顶点关联的所有边；若还要求剩余顶点连续编号，重新编号也是额外工作。 |

### 代码实现

我们用数组下标代替单链表里的指针。假设先后输入无向边 $\{0,1\}$ 和 $\{0,2\}$。第一条边占记录 `0` 和 `1`，第二条占记录 `2` 和 `3`。所以顶点 $0$ 的两个记录并不挨着，得让记录 `0` 的 `next` 指向记录 `2`。把每条链最后一个记录的下标暂存在 `tail` 里，每次追加就不用从头找起。

如果最后又读到 $\{1,0\}$，这张图就不符合要求了。为了不在目标对象里留下半张图，我们先检查完所有输入。检查 $\{0,1\}$ 时，既在 `seen[0]` 里把编号 $1$ 对应的那一位设为 $1$，也在 `seen[1]` 里把编号 $0$ 对应的那一位设为 $1$。这样即使下次交换了端点，也能认出重边。有向图只做前一项记录，给反向弧留出位置。

```c
#include <limits.h>
#include <stdbool.h>
#include <stddef.h>
#include <stdint.h>
#include <stdlib.h>

enum
{
    GRAPH_CAPACITY = 32,
    GRAPH_ARC_CAPACITY = GRAPH_CAPACITY * (GRAPH_CAPACITY - 1),
    GRAPH_EDGE_CAPACITY = GRAPH_ARC_CAPACITY / 2
};

_Static_assert(INT_MIN >= INT32_MIN && INT_MAX <= INT32_MAX, "edge weights must fit in int32_t");
_Static_assert(GRAPH_CAPACITY <= 64, "vertex numbers must fit in a 64-bit mask");

#define GRAPH_INF INT64_MAX

typedef struct
{
    int from;
    int to;
    int weight;
} GraphEdge;

typedef struct
{
    int vertex_count;
    bool directed;
    int64_t weight[GRAPH_CAPACITY][GRAPH_CAPACITY];
} GraphMatrix;

typedef struct
{
    int to;
    int weight;
    int next;
} GraphArc;

typedef struct
{
    int vertex_count;
    bool directed;
    int first[GRAPH_CAPACITY];
    GraphArc arcs[GRAPH_ARC_CAPACITY];
} GraphList;

static bool graph_edges_valid(int vertex_count, bool directed, const GraphEdge *edges,
                              int edge_count)
{
    if (vertex_count < 0 || vertex_count > GRAPH_CAPACITY || edge_count < 0)
        return false;
    int max_edges = vertex_count * (vertex_count - 1);
    if (edge_count > (directed ? max_edges : max_edges / 2))
        return false;

    uint64_t seen[GRAPH_CAPACITY];
    for (int i = 0; i < vertex_count; ++i) seen[i] = 0;
    for (int i = 0; i < edge_count; ++i)
    {
        int from = edges[i].from;
        int to = edges[i].to;
        if (from < 0 || from >= vertex_count || to < 0 || to >= vertex_count || from == to)
            return false;
        uint64_t bit = UINT64_C(1) << to;
        if ((seen[from] & bit) != 0)
            return false;
        seen[from] |= bit;
        if (!directed)
            seen[to] |= UINT64_C(1) << from;
    }
    return true;
}

bool graph_matrix_build(GraphMatrix *graph, int vertex_count, bool directed, const GraphEdge *edges,
                        int edge_count)
{
    if (!graph_edges_valid(vertex_count, directed, edges, edge_count))
        return false;
    graph->vertex_count = vertex_count;
    graph->directed = directed;
    for (int from = 0; from < vertex_count; ++from)
        for (int to = 0; to < vertex_count; ++to) graph->weight[from][to] = GRAPH_INF;
    for (int i = 0; i < edge_count; ++i)
    {
        GraphEdge edge = edges[i];
        graph->weight[edge.from][edge.to] = edge.weight;
        if (!directed)
            graph->weight[edge.to][edge.from] = edge.weight;
    }
    return true;
}

static void graph_list_append(GraphList *graph, int *tail, int index, int from, int to, int weight)
{
    graph->arcs[index] = (GraphArc){.to = to, .weight = weight, .next = -1};
    if (tail[from] == -1)
        graph->first[from] = index;
    else
        graph->arcs[tail[from]].next = index;
    tail[from] = index;
}

bool graph_list_build(GraphList *graph, int vertex_count, bool directed, const GraphEdge *edges,
                      int edge_count)
{
    if (!graph_edges_valid(vertex_count, directed, edges, edge_count))
        return false;
    graph->vertex_count = vertex_count;
    graph->directed = directed;
    int tail[GRAPH_CAPACITY];
    for (int i = 0; i < vertex_count; ++i)
    {
        graph->first[i] = -1;
        tail[i] = -1;
    }
    int index = 0;
    for (int i = 0; i < edge_count; ++i)
    {
        GraphEdge edge = edges[i];
        graph_list_append(graph, tail, index++, edge.from, edge.to, edge.weight);
        if (!directed)
            graph_list_append(graph, tail, index++, edge.to, edge.from, edge.weight);
    }
    return true;
}
```

### 复杂度分析

下表按有效区域计；在邻接表中，$d^+(u)$ 表示有向图的出度，在无向图中用 $\deg(u)$ 代替。

| 操作 | 邻接矩阵 | 普通邻接表（出边表） |
| --- | --- | --- |
| 从编号边集建图 | $\Theta(n^2+m)$ | $\Theta(n+m)$ |
| 存储有效区域 | $\Theta(n^2)$ | $\Theta(n+m)$ |
| 检查 $u\to v$ 是否存在 | $\Theta(1)$ | 最坏 $\Theta(1+d^+(u))$ |
| 枚举 $u$ 的出邻接点 | $\Theta(n)$ | $\Theta(1+d^+(u))$ |
| 有向图枚举 $u$ 的入邻接点 | $\Theta(n)$ | 无入边索引时最坏 $\Theta(n+m)$ |

表中的 $1+d^+(u)$ 多出来的 $1$ 是查看表头的代价，哪怕 $u$ 没有出边也要做这一步。反过来找入边时，任何一个顶点的链上都可能写着 $u$，所以只查 $u$ 自己的链就不够了。

这里的代码为容量预留整块数组：若容量为 $C$，两种结构实际都预留 $\Theta(C^2)$；邻接表只写有效记录，若改为按实际顶点和边数提供存储，其空间才随 $n+m$ 增长。给定邻接表前驱时摘链为常数时间，但按端点删除仍要先定位记录；无向普通邻接表还要处理另一端的对应记录。

### 十字链表与邻接多重表

假如既要查「从 $0$ 可以去哪里」，又要查「哪些地方能到 $1$」，我们可以各建一张出边表和入边表。但若 $0\to1$ 改了票价，只改出边表，从目的地查到的就还是旧价。

其实，需要两份的是找路的链接，票价只用记一次。**十字链表**让同一条弧记录同时属于两条链：一条是弧尾的出边链，另一条是弧头的入边链。

![有向图的十字链表](./data-structure-07-graph/graph-crosslist.png)

先区分两类编号：`tail` 和 `head` 存的是**顶点编号**；表头和后继链接存的是**弧记录下标**。实线沿出边链，虚线沿入边链。不论箭头落在目标记录的哪一格，都指向**整条弧记录**；`-1` 表示表头为空或链已结束。图中省略了代码中的边权 `edge.weight`。

| 图中字段 | 代码中的字段 | 含义 |
| --- | --- | --- |
| `tail` | `arcs[i].edge.from` | 弧尾：这条弧从哪个顶点出发 |
| `head` | `arcs[i].edge.to` | 弧头：这条弧指向哪个顶点；不是链表表头 |
| `firstout` | `first_out[v]` | 顶点 `v` 的第一条出弧 |
| `firstin` | `first_in[v]` | 顶点 `v` 的第一条入弧 |
| `tlink` | `arcs[i].next_out` | 下一条同弧尾（`tail`）的弧 |
| `hlink` | `arcs[i].next_in` | 下一条同弧头（`head`）的弧 |

用同一条弧 $a_0=(0,1)$ 走两遍：

- **枚举顶点 $0$ 的出边**：从 `first_out[0]` 找到 $a_0$，再沿它的 `tlink` 找到 $a_1=(0,2)$。两条弧都从 $0$ 出发。
- **枚举顶点 $1$ 的入边**：从 `first_in[1]` 也找到 $a_0$，这次沿它的 `hlink` 找到 $a_2=(2,1)$。两条弧都指向 $1$。

两个表头引用的是**同一条** $a_0$。按图中 $a_0$ 到 $a_3$ 的顺序传入弧，代码会倒序头插。轮到 $a_0$ 时，两个旧表头分别是 $a_1$ 和 $a_2$；先把它们存进 $a_0$ 的两个链接，再让两个表头都指向 $a_0$。

普通无向邻接表也有两处票价要改。我们仍然只存一条边记录，让两个端点都能找到它，就得到了**邻接多重表**。这次没有固定的入、出之分，难处变成了到了记录以后怎样继续走。

![无向图的邻接多重表](./data-structure-07-graph/graph-multilist.png)

这里也要区分顶点编号和边记录下标。`ivex`、`jvex` 存的是两个端点，谁在前只是记录的写法，**不表示边有方向**。其余三个字段存边记录下标，`-1` 的含义与上图相同，箭头也指向整条记录。

| 图中字段 | 代码中的字段 | 含义 |
| --- | --- | --- |
| `ivex` | `edges[i].edge.from` | 这条边记录的第一个端点 |
| `jvex` | `edges[i].edge.to` | 这条边记录的第二个端点 |
| `firstedge` | `first[v]` | 顶点 `v` 的第一条关联边 |
| `ilink` | `edges[i].next_from` | 在第一个端点的链上，排在这条边之后的边 |
| `jlink` | `edges[i].next_to` | 在第二个端点的链上，排在这条边之后的边 |

例如 $e_0=\{0,1\}$ 同时是顶点 $0$ 和 $1$ 的第一条关联边。枚举顶点 $0$ 时，$0$ 是 $e_0$ 的 `ivex`，所以沿 `ilink` 找到 $e_1=\{0,2\}$。枚举顶点 $1$ 时，$1$ 是 $e_0$ 的 `jvex`，所以沿 `jlink` 找到 $e_2=\{1,2\}$。

注意，**走完整条链时，固定的是要查的顶点，不是要跟的字段**。继续枚举顶点 $1$，到达 $e_2$ 后，$1$ 变成了这条记录的 `ivex`，下一步要改跟 `ilink`，才能找到 $e_3=\{1,3\}$。这就是 `graph_multi_next` 每次都要比较 `vertex` 和当前记录的 `edge.from` 的原因。
假如我们从 $e_0$ 开始就认准 `jlink`，到了 $e_2=\{1,2\}$ 还沿 `jlink` 走，查的就变成了顶点 $2$ 的下一条边。即使这时读到 `-1`，也只能说明 $2$ 的链到头了，不能说明 $1$ 的边已经找完。


| 易混淆点 | 十字链表 | 邻接多重表 |
| --- | --- | --- |
| 适用逻辑结构 | 有向图 | 无向图 |
| 顶点的表头 | 入边、出边各一个 | 关联边表头一个 |
| 同一记录属于 | 弧尾的出边链、弧头的入边链 | 两个端点各自的关联边链 |
| 下一项怎么选 | 取决于查的是入边还是出边 | 取决于当前顶点匹配哪个端点 |

#### 接口约定

`graph_cross_build` 构造有向图的十字链表，`graph_multi_build` 构造无向图的邻接多重表；继承前述建图约定。记录下标等于该边在输入数组中的下标。`graph_multi_next` 的 `index` 必须是与 `vertex` 关联的有效边下标，返回下一条关联边的下标，无下一条返回 `-1`。

#### 代码实现

两种构造均从最后一条输入边向前处理，每次在两条链中头插。这样不必另存链尾，也能让遍历各条链时看到的记录按输入顺序排列。

```c
typedef struct
{
    GraphEdge edge;
    int next_out;
    int next_in;
} GraphCrossArc;

typedef struct
{
    int vertex_count;
    int first_out[GRAPH_CAPACITY];
    int first_in[GRAPH_CAPACITY];
    GraphCrossArc arcs[GRAPH_ARC_CAPACITY];
} GraphCrossList;

typedef struct
{
    GraphEdge edge;
    int next_from;
    int next_to;
} GraphMultiEdge;

typedef struct
{
    int vertex_count;
    int first[GRAPH_CAPACITY];
    GraphMultiEdge edges[GRAPH_EDGE_CAPACITY];
} GraphMultiList;

bool graph_cross_build(GraphCrossList *graph, int vertex_count, const GraphEdge *edges,
                       int edge_count)
{
    if (!graph_edges_valid(vertex_count, true, edges, edge_count))
        return false;
    graph->vertex_count = vertex_count;
    for (int i = 0; i < vertex_count; ++i)
    {
        graph->first_out[i] = -1;
        graph->first_in[i] = -1;
    }
    for (int i = edge_count - 1; i >= 0; --i)
    {
        GraphEdge edge = edges[i];
        graph->arcs[i] = (GraphCrossArc){
            .edge = edge,
            .next_out = graph->first_out[edge.from],
            .next_in = graph->first_in[edge.to],
        };
        graph->first_out[edge.from] = i;
        graph->first_in[edge.to] = i;
    }
    return true;
}

bool graph_multi_build(GraphMultiList *graph, int vertex_count, const GraphEdge *edges,
                       int edge_count)
{
    if (!graph_edges_valid(vertex_count, false, edges, edge_count))
        return false;
    graph->vertex_count = vertex_count;
    for (int i = 0; i < vertex_count; ++i) graph->first[i] = -1;
    for (int i = edge_count - 1; i >= 0; --i)
    {
        GraphEdge edge = edges[i];
        graph->edges[i] = (GraphMultiEdge){
            .edge = edge,
            .next_from = graph->first[edge.from],
            .next_to = graph->first[edge.to],
        };
        graph->first[edge.from] = i;
        graph->first[edge.to] = i;
    }
    return true;
}

int graph_multi_next(const GraphMultiList *graph, int vertex, int index)
{
    const GraphMultiEdge *edge = &graph->edges[index];
    return vertex == edge->edge.from ? edge->next_from : edge->next_to;
}
```

#### 复杂度分析

两种构造均为 $\Theta(n+m)$ 时间，逻辑存储均为 $\Theta(n+m)$，代码按固定容量预留空间。十字链表可按入度或出度枚举对应弧，邻接多重表可按度数枚举关联边。共享记录省去了同步更新两份边权，但删除边依然需要从两条链中摘除；只有两边的前驱链接都已定位时，改链才是常数时间。

## 图的遍历

### 算法思想

我们想把各场馆依次登记一遍，每处只登记一次。上一章遍历树时，只管沿孩子指针往下走，不会重新走到双亲。换成双向线路，从 $0$ 走到 $1$，下一步就可能又回到 $0$。即使规定不走回头路，绕四边形一周仍会回到原处。

我们在名单旁边加一列记号。第一次遇到一个顶点，叫作**发现**它，这时就登记并做记号。以后再遇到它，只看记号，不再登记。检查一个顶点的邻接点，看看还能发现谁，叫作**扩展**这个顶点。

从 $0$ 出发，检查到第一个新邻接点 $1$ 时，我们面临一个选择：马上去看 $1$ 通往哪里，还是先把 $0$ 的其他邻接点找全？

#### 深度优先搜索（DFS）：沿一条路走到底

![同一张图的 DFS 与 BFS 发现边](./data-structure-07-graph/graph-traversal.png)

图中高亮的是**发现边**，即第一次发现新顶点时所走的边，而不是搜索检查过的所有边。

先看左图。我们从 $0$ 出发，按编号从小到大检查邻接点。刚发现 $1$，就暂停对 $0$ 的检查，转去检查 $1$。在 $1$ 处跳过已登记的 $0$，发现 $3$，又立刻去看 $3$ 的邻接点。这种一发现新顶点就递归进入的办法称为**深度优先搜索**（DFS）。

| 刚做完的事 | 还没检查完就暂停、或正在检查的顶点（最右边是当前顶点） | 接下来做什么 |
| --- | --- | --- |
| 从 $0$ 经 $1$ 发现 $3$ | $0,1,3$ | $3$ 的邻接点中，$1$ 已见过，先去 $2$ |
| 发现 $2$ | $0,1,3,2$ | $2$ 的邻接点 $0,3$ 都已登记，返回 |
| 回到 $3$ | $0,1,3$ | 从刚才停下的地方继续，发现 $4$ |
| 检查完 $4$，再退回 $3$ 和 $1$，两处也都检查完了 | $0$ | $0$ 还有邻接点 $2$，但它已经由 $3$ 发现了 |

于是第一轮的发现顺序是 $0,1,3,2,4$。最后从 $0$ 看到了 $2$，却没有保留 $0$–$2$ 这条边，因为 $2$ 在名单上已经有了来处。孤立顶点 $5$ 还没登记，我们从它另起一轮。

#### 广度优先搜索（BFS）：逐层访问顶点

再看右图。我们想先列出从 $0$ 坐一段车就能到的地方，再列出至少要坐两段车的地方。这样一来，刚才走到 $1$ 就去找 $3$ 的做法就不合适了：$3$ 要坐两段车才能到，直达的 $2$ 却还没登记。

我们把已经发现、等着扩展的顶点排成队。扩展 $0$ 时依次把 $1,2$ 放到队尾。轮到 $1$，新发现的 $3$ 也只能排在 $2$ 后面。这就是**广度优先搜索**（BFS）。下表队头在左，每行记录这一轮结束后的状态。

| 本轮扩展 | 扩展后等待队列 | 当前发现序列 |
| --- | --- | --- |
| 尚未扩展，先发现 $0$ | $0$ | $0$ |
| $0$ | $1,2$ | $0,1,2$ |
| $1$ | $2,3$ | $0,1,2,3$ |
| $2$ | $3$ | $0,1,2,3$ |
| $3$ | $4$ | $0,1,2,3,4$ |
| $4$ | 空 | $0,1,2,3,4$ |
| 从 $5$ 开始并扩展它 | 空 | $0,1,2,3,4,5$ |

留意扩展 $2$ 这一行。$2$ 也通往 $3$，这时 $3$ 还没有出队。若等到出队才做记号，我们就会把 $3$ 又排到自己后面，连「是谁发现了 $3$」也可能记错。**入队就标记**，队里才不会出现重复的顶点。

| 易混淆点 | DFS | BFS |
| --- | --- | --- |
| 接下来扩展谁 | 刚发现的邻接点 | 等待最久的顶点 |
| 保存的待办状态 | 当前搜索路径及各层扫描进度 | 已发现、尚待扩展的顶点 |
| 发现边能保证什么 | 构成搜索树，不保证到根的边数最少 | 从本轮起点沿发现边到顶点，所走边数最少 |

把起点放在第 $0$ 层。扩展它时发现的顶点都能沿一条边到达，放在第 $1$ 层。扩展第 $1$ 层时新发现的顶点，能沿两条边到达，又不可能直达，否则刚才就该发现了。这些顶点属于第 $2$ 层。

同样地，扩展第 $k$ 层时，新发现的顶点都排在剩下的第 $k$ 层之后。它们沿发现边走 $k+1$ 步就能到达。如果有更短的走法，最后一步之前的那个顶点至多走 $k-1$ 步就能到，早已扩展过，不会等到现在才发现它们。所以 BFS 找到的是从**本轮起点**出发边数最少的路径。若直达车要坐一小时，换一次车却只要半小时，边数少就不代表时间短了。

#### 一轮结束后还有哪些点没登记

一轮结束时，所有登记过的顶点都扩展完了。如果起点还能到某个未登记的顶点，沿这条路径找第一个没登记的点，它的前一个点已经扩展过，怎么会漏掉这条边呢？所以从第一个起点能到达的顶点都找全了。

要遍历全图，我们再按编号找下一个没登记的顶点，保留旧记号，继续搜索。无向图中每轮恰好走遍一个连通分量。有向图中，只有 $0\to1$ 时从 $0$ 出发一轮就够了，却有两个强连通分量。若先从 $1$ 出发，第一轮只能发现 $1$，第二轮从 $0$ 出发遇到 $1$ 也不再重复登记。

即使起点不变，若从 $0$ 先去 $2$ 而不是 $1$，发现顺序也会改变。只有固定算法、各轮起点顺序和邻接点顺序，才确定了遍历序列。

### 接口约定

`graph_matrix_dfs`、`graph_matrix_bfs`、`graph_list_dfs`、`graph_list_bfs` 输入有效图和调用者提供的 `GraphWalk` 输出对象，不修改图，也不读边权。它们按编号递增选择根：非空图先从 `0` 出发，再补扫。矩阵按列号、邻接表按链顺序枚举出边。

`order[0..length)` 保存顶点的发现顺序；`parent[v]` 是首次发现 `v` 的顶点，若 `v` 是本轮根则为 `-1`。空图只产生 `length == 0`，未要求初始化有效范围之外的数组项。

### 代码实现

先看邻接矩阵版。`parent[v]` 既记录发现 `v` 的顶点，也充当发现标记：`-2` 表示未发现，`-1` 表示已发现且是本轮的根，非负值则是发现它的顶点编号。因此不必另设标记数组。

BFS 的发现顺序就是入队顺序，可以直接把 `order` 中尚未扩展的后缀当作队列。`front` 指向下一项待扩展的顶点，`length` 标记队尾之后的位置；发现新顶点时把它追加到结果，也就完成了入队。已经扩展的顶点仍留在数组中，作为发现顺序的一部分。

一轮搜索结束后，外层循环继续按编号递增检查顶点，跳过已经发现的点；遇到的第一个未发现顶点就是下一轮的根。

```c
enum
{
    GRAPH_UNDISCOVERED = -2
};

typedef struct
{
    int length;
    int order[GRAPH_CAPACITY];
    int parent[GRAPH_CAPACITY];
} GraphWalk;

static void graph_walk_init(GraphWalk *walk, int vertex_count)
{
    walk->length = 0;
    for (int i = 0; i < vertex_count; ++i) walk->parent[i] = GRAPH_UNDISCOVERED;
}

static void graph_discover(GraphWalk *walk, int vertex, int parent)
{
    walk->parent[vertex] = parent;
    walk->order[walk->length++] = vertex;
}

static void graph_matrix_dfs_visit(const GraphMatrix *graph, int from, GraphWalk *walk)
{
    for (int to = 0; to < graph->vertex_count; ++to)
    {
        if (graph->weight[from][to] != GRAPH_INF && walk->parent[to] == GRAPH_UNDISCOVERED)
        {
            graph_discover(walk, to, from);
            graph_matrix_dfs_visit(graph, to, walk);
        }
    }
}

void graph_matrix_dfs(const GraphMatrix *graph, GraphWalk *walk)
{
    graph_walk_init(walk, graph->vertex_count);
    for (int root = 0; root < graph->vertex_count; ++root)
    {
        if (walk->parent[root] == GRAPH_UNDISCOVERED)
        {
            graph_discover(walk, root, -1);
            graph_matrix_dfs_visit(graph, root, walk);
        }
    }
}

void graph_matrix_bfs(const GraphMatrix *graph, GraphWalk *walk)
{
    graph_walk_init(walk, graph->vertex_count);
    for (int root = 0; root < graph->vertex_count; ++root)
    {
        if (walk->parent[root] != GRAPH_UNDISCOVERED)
            continue;
        int front = walk->length;
        graph_discover(walk, root, -1);
        while (front < walk->length)
        {
            int from = walk->order[front++];
            for (int to = 0; to < graph->vertex_count; ++to)
                if (graph->weight[from][to] != GRAPH_INF && walk->parent[to] == GRAPH_UNDISCOVERED)
                    graph_discover(walk, to, from);
        }
    }
}
```

邻接表版唯一的变化是把扫描矩阵的一整行改为沿邻接链枚举出邻接点。

```c
/* 只有内层枚举改为沿邻接链前进；发现时机、换根规则及
   BFS 复用 order 的待扩展后缀作队列的写法均与矩阵版相同。 */
static void graph_list_dfs_visit(const GraphList *graph, int from, GraphWalk *walk)
{
    for (int i = graph->first[from]; i != -1; i = graph->arcs[i].next)
    {
        int to = graph->arcs[i].to;
        if (walk->parent[to] == GRAPH_UNDISCOVERED)
        {
            graph_discover(walk, to, from);
            graph_list_dfs_visit(graph, to, walk);
        }
    }
}

void graph_list_dfs(const GraphList *graph, GraphWalk *walk)
{
    graph_walk_init(walk, graph->vertex_count);
    for (int root = 0; root < graph->vertex_count; ++root)
    {
        if (walk->parent[root] == GRAPH_UNDISCOVERED)
        {
            graph_discover(walk, root, -1);
            graph_list_dfs_visit(graph, root, walk);
        }
    }
}

void graph_list_bfs(const GraphList *graph, GraphWalk *walk)
{
    graph_walk_init(walk, graph->vertex_count);
    for (int root = 0; root < graph->vertex_count; ++root)
    {
        if (walk->parent[root] != GRAPH_UNDISCOVERED)
            continue;
        int front = walk->length;
        graph_discover(walk, root, -1);
        while (front < walk->length)
        {
            int from = walk->order[front++];
            for (int i = graph->first[from]; i != -1; i = graph->arcs[i].next)
            {
                int to = graph->arcs[i].to;
                if (walk->parent[to] == GRAPH_UNDISCOVERED)
                    graph_discover(walk, to, from);
            }
        }
    }
}
```

如果不用递归，能不能在检查 $0$ 时就把所有邻接点压栈并标记？这样一来，$2$ 的双亲已经写成了 $0$，后来从 $3$ 再看到 $2$ 就会跳过它。要复现递归 DFS 的发现边，显式栈中的每一层还得记住下一条没检查的边。先只进入 $1$，等这一支全部返回，才接着检查 $0$ 的下一个邻接点。

### 复杂度分析

全图遍历要初始化标记并选出各轮起点，这两步共 $\Theta(n)$。矩阵表示下，每访问一个顶点要扫描一整行，时间为 $\Theta(n^2)$。邻接表下，每个顶点访问一次，每个有效记录扫描一次（无向图每条边的两份记录都扫描），时间为 $\Theta(n+m)$。

每个顶点只进入一次 DFS，合计 $n$ 次调用，却不一定要同时保留 $n$ 层。比如上面的 $2$ 返回后，$4$ 就能用刚才那一层的位置。设搜索树中最长的根到叶路径上有 $h$ 个顶点，递归栈峰值就是 $\Theta(h)$，一条长链可以使 $h=n$。

两种遍历把结果也算在内都需要 $\Theta(n)$ 空间。不计结果时，DFS 仍需上述递归栈，BFS 因为借用了输出数组作队列，只需常数额外空间。

## 生成树与最小生成树

### 遍历与生成树的构造

若通信网只要求任意两个站点之间能互通，就不必保留所有备用链路。例如，$A,B,C$ 两两相连时，去掉 $AC$ 仍可经 $B$ 连通；再去掉任意一条边，就会出现孤立站点。保留全部顶点和最少必要连接，得到的就是一棵生成树。

图论中的**树**是连通且无环的无向图。若只用无向连通图 $G$ 中已有的边，把它的全部顶点连成一棵树，就得到了 $G$ 的一棵**生成树**。

树中任意两点间都有简单路径，因为树连通。而且这样的路径只有一条：假如有两条，从它们分开的地方走到再次汇合的地方，两段路就围出了一个环。因此删去哪怕一条树边，它的两个端点就再也无法互通。反过来，往树里添一条原图的非树边，它和两端之间原有的路径就构成了环。

这就是树的**极小连通**性。「极小」指再也不能删边，还没比较费用。任选一个顶点当根，其他每个顶点沿唯一的路往根走，第一条边就是它与双亲之间的边。每条树边恰好这样数到一次，所以 $n$ 个顶点的生成树恰有 $n-1$ 条边。

从任意顶点开始 DFS 或 BFS，每首次发现一个非根顶点 $v$，就保留发现它的边。上一节的 `parent[v]` 给出了这条边的另一个端点；`parent[v] == -1` 表示 $v$ 是一棵遍历树的根，不贡献边。每条发现边都把一个新顶点接到已发现的顶点上，因此不会成环；沿 `parent[]` 回退一定会到根，因此一个连通分量内得到一棵树。**树边不是遍历时检查过的所有边**：检查到已发现的顶点，不会产生新的树边。

![从同一个起点得到的 DFS 与 BFS 生成树](./data-structure-07-graph/spanning-search.png)

图中从 $A$ 出发、按字母次序考察邻接点，DFS 的发现次序为 $A,B,C,E,D$，BFS 为 $A,B,D,E,C$。关键区别是 $E$：DFS 从 $A$ 先走到 $B$，再沿 $BE$ 发现它；BFS 扫描 $A$ 的邻接点时就沿 $AE$ 发现了它。

对**同一个起点**，BFS 生成树中顶点 $v$ 的深度就是原图中从根到 $v$ 的最少边数；DFS 树中到 $v$ 的路径不一定最短。因此，以最长根到顶点路径的边数计，BFS 树高不超过 DFS 树高。图中两棵树的高度同为 $2$；若改用三角形 $A,B,C$，从 $A$ 出发的 BFS 树高度为 $1$，DFS 沿 $A,B,C$ 得到的树高度为 $2$。换了起点便不能用这个论证比较。

无向图若不连通，遍历一个分量后，从尚未发现的顶点重新开始。所有分量的生成树合在一起称为**生成森林**，有 $c$ 个连通分量就有 $c$ 个根、$n-c$ 条树边，孤立顶点本身就是一棵树。从已经填好的 `parent[]` 提取全部发现边，只需再扫描一次顶点，时间为 $\Theta(n)$；得到 `parent[]` 的遍历代价仍取决于图的存储方式。

### 贪心选边的依据

若边权表示连接两个站点的施工费用，生成树之间就有了优劣：无向带权连通图中，边权和最小的生成树称为**最小生成树**（minimum spanning tree，MST）。非连通图没有生成树；在每个连通分量各选一棵最小生成树，得到**最小生成森林**（minimum spanning forest，MSF）。不能任意省掉某个分量的边来减少总权值，因为这个分量内部仍须连通。

既然只需要 $n-1$ 条边，我们能不能把报价单从低到高排好，照着买前 $n-1$ 条？假设三个站点围成三角形，三条边分别要 $1,2,3$ 万元。第四个站点只有一条报价 $10$ 万元的线路能接进来。照单买最便宜的三条，钱都花在了三角形里，第四个站点还是孤零零的。

那条最贵的线反倒非买不可。把第四个站点圈起来，其他三个站点留在圈外。要让圈内外互通，至少得有一条线穿过圈的边界。这次只有一条可选，若有好几条，我们能不能放心地选其中最便宜的？

把顶点分成非空的两侧 $S$ 和 $V\setminus S$，称为一个**割**；两端分别在两侧的边叫**跨割边**。每次只根据眼前的比较作出选择，以后不再撤销，叫作**贪心**选择。为了让前面选好的边也能保留，我们画圈时不能把已经接好的线路截成两半。

设在一个连通分量内，已经选中的边集 $F$ 能扩充为某棵最小生成树，而且 $F$ 中没有边跨过当前的割。那么，任取一条最轻跨割边 $e$，$F\cup\{e\}$ 仍能扩充为一棵最小生成树。这就是这里所用的**割性质**。

证明用一次交换。取包含 $F$ 的一棵最小生成树 $T$。下图左侧画出加入 $e$ 后的环，右侧画出删去 $f$ 后保留下来的树。

![割性质的一次交换](./data-structure-07-graph/graph-mst-cut.png)

1. 若 $e$ 已在 $T$ 中，无须修改：$T$ 已经包含 $F\cup\{e\}$。
2. 若 $e$ 不在 $T$ 中，加入它就会与两端之间原有的唯一简单路径形成一个环。图中，$e$ 连接 $A$ 与 $D$，树中原有的路径是 $A,B,C,D$。这条路径从割的一侧走到另一侧，必经过另一条跨割边 $f$，图中就是 $BC$。由于 $F$ 中没有跨割边，$f\notin F$。
3. 删去 $f$ 后，原来经过 $f$ 的路线仍可沿环的其余边绕行；图中 $B$ 和 $C$ 改走 $B,A,D,C$。因此图仍连通，且唯一的环已消失，得到的仍是包含 $F\cup\{e\}$ 的生成树。

由于 $e$ 是最轻跨割边，$w(e)\le w(f)$。图中两条边的权都是 $4$；一般地，总权值变化为 $w(e)-w(f)\le 0$。原树 $T$ 已经最优，故交换后的树也是最小生成树。

这个论证只比较权值，不要求权值为正。若有多条并列最轻跨割边，任选一条都安全；但不同的选法可能得到不同的边集。**最优总权值相同，不代表最小生成树唯一**；反过来，仅有同权边也不必然导致多个最优解。

例如，一个三角形的边权都是 $1$，删去哪条都会得到总权为 $2$ 的最小生成树。若把其中一条改成 $3$，另外两条虽然仍然同权，最优解却只剩下选它们这一种。接下来的两种算法，区别就在于每一步怎样画这个圈。

### Prim 算法

#### 算法思想

最直接的画法是先圈住一个顶点，比如下图中的 $0$。从 $0$ 可以花 $10$ 接到 $1$，也可以花 $3$ 接到 $2$。先花 $3$，把 $2$ 也圈进来。这就是 Prim（普里姆）算法的第一步。

![课件六顶点带权图及 Prim 选出的树](./data-structure-07-graph/graph-mst-prim.png)

看左图，圈里现在有 $0,2$。去 $1$ 除了原先报价 $10$ 的线路，现在还有从 $2$ 出发、报价 $5$ 的线路。我们先把去 $1$ 的报价改成 $5$，却不急着买。因为 $2$ 还可以花 $2$ 接到 $4$，这才是这一轮最便宜的选择。

把圈内的顶点记为 $U$。每轮我们都在割 $(U,V\setminus U)$ 上挑一条最轻的跨割边，把圈外的那个端点接进来。当前树已选的边都在圈内，割性质保证以前的选择可以保留。若再也没有跨割边，当前分量就已经接完了，否则从圈里到遗漏顶点的路上总得有一步跨出去。还有剩余顶点时，就选一个作为下一棵树的根。

我们不用每次重新比较所有跨割边。只要给每个圈外顶点 $v$ 留一份最低报价 `best[v]`，再用 `from[v]` 记下这份报价来自哪个圈内顶点。没有报价就记 `GRAPH_INF`。所有报价中最小的那份，正是整个割上最轻的边。

新纳入 $u$ 后，对仍在圈外的 $v$ 来说，原有报价都还算数，只有 $u$ 可能带来新报价。因此只需检查矩阵第 $u$ 行。下表每行是纳入一个顶点、更新完报价后的状态，$u\!:\!w$ 表示来自 $u$ 的报价 $w$，`—` 表示还没有报价，`✓` 表示已纳入。右图保留了最终选中的边。

| 本轮纳入的点（所用边） | $U$ | $0$ | $1$ | $2$ | $3$ | $4$ | $5$ |
| --- | --- | --- | --- | --- | --- | --- | --- |
| $0$（根） | $\{0\}$ | ✓ | $0:10$ | $0:3$ | — | — | — |
| $2$（$0$–$2$） | $\{0,2\}$ | ✓ | $2:5$ | ✓ | — | $2:2$ | — |
| $4$（$2$–$4$） | $\{0,2,4\}$ | ✓ | $2:5$ | ✓ | $4:7$ | ✓ | $4:17$ |
| $1$（$2$–$1$） | $\{0,1,2,4\}$ | ✓ | ✓ | ✓ | $4:7$ | ✓ | $4:17$ |
| $3$（$4$–$3$） | $\{0,1,2,3,4\}$ | ✓ | ✓ | ✓ | ✓ | ✓ | $3:11$ |
| $5$（$3$–$5$） | $\{0,1,2,3,4,5\}$ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |

注意接完 $4$ 后，我们又回到 $2$，花 $5$ 接入 $1$。比较的是**整个圈**向外的报价，不限于刚接进来的 $4$，也不用把从根走到 $2$ 花的 $3$ 再算一遍。

五条边的总权为 $3+2+5+7+11=28$。选中的边权并不递增：只有先花 $3$ 接入 $2$，权为 $2$ 的边才第一次跨过这个割。

#### 接口约定

| 主题 | 约定 |
| --- | --- |
| 输出对象与有效区间 | Prim 和 Kruskal 都写入调用者提供的 `GraphSpanningForest`。仅 `edges[0..edge_count)` 有效，按选边顺序存放。不保存借用指针，也不分配堆内存。 |
| 分量计数 | `component_count` 计入孤立顶点。 |
| 总权 | `total_weight` 为所有选中边的权值之和。 |
| 容量与溢出 | 森林最多有 `GRAPH_CAPACITY - 1` 条边。输入边权在 32 位有符号整数范围内，合计至多 31 条边不会使 `int64_t` 溢出。 |
| 输入要求 | `graph_prim_forest` 接受已经构造好的**无向** `GraphMatrix`，不修改输入。 |
| 同权规则 | 同权候选优先接入编号更小的顶点；对同一个候选顶点，保留最先发现的同权边。 |
| 断开与空图 | 断开不是错误。每次从最小编号的剩余顶点重启。空图得到零个分量、零条边与总权 $0$；非空图中每个孤立顶点产生一个分量，但不写入边。 |

#### 代码实现

```c
typedef struct
{
    GraphEdge edges[GRAPH_CAPACITY - 1];
    int edge_count;
    int component_count;
    int64_t total_weight;
} GraphSpanningForest;

void graph_prim_forest(const GraphMatrix *graph, GraphSpanningForest *forest)
{
    int vertex_count = graph->vertex_count;
    bool included[GRAPH_CAPACITY] = {false};
    int64_t best[GRAPH_CAPACITY];
    int from[GRAPH_CAPACITY];
    for (int v = 0; v < vertex_count; ++v)
    {
        best[v] = GRAPH_INF;
        from[v] = -1;
    }
    forest->edge_count = 0;
    forest->component_count = 0;
    forest->total_weight = 0;

    for (int i = 0; i < vertex_count; ++i)
    {
        int u = -1;
        for (int v = 0; v < vertex_count; ++v)
            if (!included[v] && (u == -1 || best[v] < best[u]))
                u = v;
        included[u] = true;
        if (from[u] == -1)
        {
            ++forest->component_count;
        }
        else
        {
            forest->edges[forest->edge_count++] = (GraphEdge){from[u], u, (int)best[u]};
            forest->total_weight += best[u];
        }

        for (int v = 0; v < vertex_count; ++v)
        {
            if (!included[v] && graph->weight[u][v] < best[v])
            {
                best[v] = graph->weight[u][v];
                from[v] = u;
            }
        }
    }
}
```

`best[v] == GRAPH_INF` 的顶点仍参与下标选择，但只有所有剩余候选均为 `GRAPH_INF` 时才会被选中。这时 `from[v]` 仍是 `-1`，表示启动新的一棵树，不会把不存在的边写入结果。

#### 复杂度分析

每轮定位下一顶点要扫描 $n$ 个候选；纳入顶点和写出选中的边只需 $O(1)$，但维护下一轮候选还须扫描矩阵的一整行。共纳入 $n$ 个顶点，时间为 $\Theta(n^2)$，候选数组和纳入标记占 $\Theta(n)$ 的辅助空间（不计输入和输出，按顶点数计）。矩阵实现适合本来就以矩阵存图的情形，尤其是稠密图。若改用邻接表和支持减小键值的二叉堆，只需按实际存在的边更新候选；计入所有顶点时，时间上界为 $O((n+m)\log n)$（$n\ge 2$），连通图可写为 $O(m\log n)$。

### Kruskal 算法

#### 算法思想

再回到那张按费用排好序的报价单。买下三角形中权为 $1,2$ 的两条边以后，三个站点已经互通了。轮到权为 $3$ 的边时，我们能不能跳过它，直接去买通向第四个站点的那条线？

我们只需问：**单靠已经买下的线路，能不能从这条边的一端走到另一端？** 能，就说明两端已经在同一棵树里，再买会成环。不能，这条边就能把两棵树接成一棵。

Kruskal（克鲁斯卡尔）算法由此出发，不指定根。最初每个顶点单独成树，按权值从小到大检查边，只接纳能合并两棵树的边。连通图选满 $n-1$ 条就能停；若图不连通，就一直检查到末尾。此时不可能还有原图的边横跨结果中的两棵树，因为两棵树如果到现在还没合并，检查那条边时也没合并，当时就应该接纳它了。

这里的圈画在哪里呢？准备接纳 $uv$ 时，圈住 $u$ 所在树的全部顶点。已经买下的线路没有一条被截断，而 $v$ 在圈外。若还有更轻的跨割边，它一定排在 $uv$ 前面。当时各棵树只会比现在更小，不可能把现在仍分开的两个端点分在同一棵树里。于是那条边早就该被接纳，两端现在也该在同一侧了。

所以 $uv$ 也是当前割上最轻的边之一。虽然我们没有像 Prim 那样逐轮列出跨割边，割性质仍然保证了每次选择都能保留在某个最优解中。

![课件带相同边权的 Kruskal 输入图及另一棵最小生成树](./data-structure-07-graph/graph-mst-kruskal.png)

左图的 $1$–$2$–$3$ 三角形有两条权为 $6$ 的边。下表先检查 $1$–$3$，因此之后跳过 $2$–$3$；右图展示相反的检查次序所得到的另一棵最小生成树：保留 $2$–$3$ 而不是 $1$–$3$，总权值不变。

| 检查的边（权） | 动作 | 检查后的各棵树（以顶点集合表示） |
| --- | --- | --- |
| 初始 | — | $\{0\},\{1\},\{2\},\{3\},\{4\},\{5\}$ |
| $1$–$2$（$5$） | 加入 | $\{0\},\{1,2\},\{3\},\{4\},\{5\}$ |
| $1$–$3$（$6$） | 加入 | $\{0\},\{1,2,3\},\{4\},\{5\}$ |
| $2$–$3$（$6$） | 跳过 | $\{0\},\{1,2,3\},\{4\},\{5\}$ |
| $0$–$5$（$10$） | 加入 | $\{0,5\},\{1,2,3\},\{4\}$ |
| $1$–$5$（$11$） | 加入 | $\{0,1,2,3,5\},\{4\}$ |
| $3$–$5$（$14$） | 跳过 | $\{0,1,2,3,5\},\{4\}$ |
| $3$–$4$（$18$） | 加入 | $\{0,1,2,3,4,5\}$ |

选中 $5$ 条边后即可停止，无须检查剩余权值为 $19,21,33$ 的边。总权值为 $5+6+10+11+18=50$。注意需要的是「选中 $n-1$ 条边」，而不是「只检查 $n-1$ 条边」。

#### 用并查集判断两端是否连通

上表中的集合如果直接写在纸上，判断 $3$ 和 $5$ 是否在一起很方便。换成程序，可以给每个顶点记一个分量编号。可是当 $1$–$5$ 把 $\{1,2,3\}$ 和 $\{0,5\}$ 接起来时，至少有一边的成员要换编号。若手头只有编号数组，还得扫一遍全体顶点，才能找全这些成员。

我们换个办法，让每个集合选一个代表。成员不一定直接认识代表，只要顺着父指针能找到它就行。代表是根，父指针指向自己。这样组织的结构叫作**并查集**（disjoint set union，DSU）。

最初每个顶点都代表自己。**查询**（find）从一个顶点出发，一直走到根。两个顶点查到同一个根，就属于同一集合。若根不同，**合并**（union）只需把一个根接到另一个根下，原来能找到前一个根的成员，往后多走一步就能找到新的代表。

| 操作 | 操作后的父指针（省略根指向自己的箭头） | 从 $4$ 找代表要走的路 |
| --- | --- | --- |
| 分别合并 $1,2$ 和 $3,4$ | $2\to1,\ 4\to3$ | $4\to3$ |
| 把根 $3$ 接到根 $1$ 下 | $2\to1,\ 4\to3,\ 3\to1$ | $4\to3\to1$ |
| 查询 $4$，顺便让它直接指向祖父 | $2\to1,\ 4\to1,\ 3\to1$ | 下次只要走 $4\to1$ |

如果总把大树挂到单个新顶点下面，最早加入的成员就会离根越来越远。我们反过来，**按大小合并**，把较小集合的根挂在较大集合的根下。这样一个成员每因合并多走一步，所在集合的大小至少翻倍。查询时还可以像最后一行那样，让当前结点改指祖父，再跳到祖父继续查，称为**路径减半**。

最后一行并没有买入 $4$–$1$。这些父指针只负责识别集合，**不是生成森林的边**。真正选中的输入边要另行保存。

#### 接口约定

`graph_kruskal_forest_sorted` 接受无向图的边数组：每条边只出现一次，端点下标有效，无自环和重边，`vertex_count` 在 `0..GRAPH_CAPACITY` 内。`edges[0..edge_count)` 必须已按权值非降序排列，同权边以输入次序处理；若 `edge_count == 0`，`edges` 可为 `NULL`。本函数不排序、不修改输入数组，断开或空图时仍返回完整的最小生成森林，与 Prim 的结果契约相同。

如果原数组无序，可以由调用者在调用前排序。C 标准库的 `qsort` 会原地重排调用者交给它的数组；若原顺序仍有用途，应先复制再排序。`qsort` 不保证稳定性，C11 也不规定其时间复杂度；若要确定同权时的选边次序，可在比较器中把端点作为次关键字。比较权值时用关系比较，不要用 `a->weight - b->weight`，因为差值可能溢出。

#### 代码实现

```c
typedef struct
{
    int parent[GRAPH_CAPACITY];
    int size[GRAPH_CAPACITY];
} MstDsu;

static int mst_dsu_find(MstDsu *dsu, int v)
{
    while (v != dsu->parent[v])
    {
        dsu->parent[v] = dsu->parent[dsu->parent[v]];
        v = dsu->parent[v];
    }
    return v;
}

static bool mst_dsu_join(MstDsu *dsu, int u, int v)
{
    u = mst_dsu_find(dsu, u);
    v = mst_dsu_find(dsu, v);
    if (u == v)
        return false;
    if (dsu->size[u] < dsu->size[v])
    {
        int temp = u;
        u = v;
        v = temp;
    }
    dsu->parent[v] = u;
    dsu->size[u] += dsu->size[v];
    return true;
}

void graph_kruskal_forest_sorted(int vertex_count, const GraphEdge *edges, int edge_count,
                                 GraphSpanningForest *forest)
{
    MstDsu dsu;
    for (int v = 0; v < vertex_count; ++v)
    {
        dsu.parent[v] = v;
        dsu.size[v] = 1;
    }
    forest->edge_count = 0;
    forest->component_count = vertex_count;
    forest->total_weight = 0;

    for (int i = 0; i < edge_count && forest->component_count > 1; ++i)
    {
        GraphEdge edge = edges[i];
        if (mst_dsu_join(&dsu, edge.from, edge.to))
        {
            forest->edges[forest->edge_count++] = edge;
            forest->total_weight += edge.weight;
            --forest->component_count;
        }
    }
}
```

只有根的 `size` 需要保持准确。每次合并恰好减少一个分量，所以 `component_count` 到达 $1$ 时，已经选中 $n-1$ 条边。其他情况下，包括若干孤立顶点没有边可接的情况，到达数组末尾即结束。

#### 复杂度分析

边已经有序，定位下一条待检查边只需 $O(1)$。按大小合并并配合路径减半后，并查集每次操作的均摊时间为 $O(\alpha(n))$，其中 $\alpha$ 是增长极慢的反阿克曼函数。初始化花费 $\Theta(n)$；最多检查 $m$ 条边，故有序核心的时间为 $O(n+m\alpha(n))$，并查集占 $\Theta(n)$ 的辅助空间（不计输入和输出，按顶点数计）。

若边无序，总代价还要加上排序：使用保证最坏 $O(m\log m)$ 的比较排序时，合计为 $O(n+m\log(m+1))$（$m=0$ 时只有初始化）。不能把这条排序界直接当成 C11 `qsort` 的保证。相较于每次重新扫描未检查的边找最轻者，先排序避免了反复定位；相较于给分量的所有成员改编号，并查集避免了每次合并扫描所有顶点。输入是稀疏图、尤其已经以边数组给出时，Kruskal 不必建立或扫描 $n\times n$ 的矩阵。

### 最小生成树与最短路径树的区别

假设三座场馆之间都有车，$AB=2,BC=2,AC=3$。如果数字是开通线路的费用，我们会开通 $AB,BC$，共花 $4$。如果数字是行车时间，乘客从 $A$ 去 $C$，经 $B$ 要花 $4$，却不如直达只花 $3$。

固定出发点 $A$，我们希望沿树走到每个可达顶点，所花时间都和原图中最快的走法一样。这样的树叫作**最短路径树**。在这个例子中要留下 $AB,AC$，两条边的权值加起来是 $5$，比最小生成树多了 $1$。

| 比较项 | 最小生成树 | 最短路径树 |
| --- | --- | --- |
| 优化目标 | 所选边的权值总和最小 | 从固定源点到每个可达顶点的树上距离都等于原图最短距离 |
| 源点 | 不参与目标；Prim 的起点只影响构造过程 | 是问题输入；换源点可能改变最优路径 |
| 典型用途 | 最低总造价连通各站点 | 确定从同一个站点到各站点的最短路线 |

两种算法做决定的时刻其实很好找。刚接入 $B$ 时，Prim 看的是 $BC$ 的报价 $2$ 比 $AC$ 的 $3$ 低。乘客却还要算上赶到 $B$ 花的 $2$。下一节我们就来看看，怎样把这笔账记下来。

## 最短路径

从一座城市到另一座城市，直达不一定最省时；经过两次换乘，也可能比走一条拥堵的直达线路快。在带权图中，**路径长度**在本节指路径上各边的权值之和，不是经过的边数；在可行路线中，长度最小的就是**最短路径**。以下以有向图为例，无向边可以看成两条方向相反、权值相同的弧。

| 要求 | 本节算法 | 适用范围 |
| --- | --- | --- |
| **单源最短路径**：固定一个源点，求它到各顶点的最短路径 | Dijkstra | 所有边权非负，允许零权边 |
| **全源最短路径**：求任意有序顶点对之间的最短路径 | Floyd–Warshall（简称 Floyd） | 允许负权边；有负权环时可识别受影响的点对 |

先分清三种容易混淆的情况：没有边、没有路线和距离为 $0$。例如，图中只有 $0\to1$（权值 $0$）和 $1\to2$（权值 $4$）两条边。虽然 `weight[0][2]` 是 `GRAPH_INF`，$0$ 仍可经 $1$ 到达 $2$，距离为 $4$；反过来，$2$ 到 $0$ 没有路线，距离为 $\infty$。$0$ 到 $1$ 的距离是 $0$，不能把这条边当作不存在。

$0$ 到自身不必走任何边，空路径长 $0$。本章的**存储矩阵**记录直接的边，用 $\infty$ 表示无边；简单图没有自环，所以对角线也记 $\infty$。本节的**距离矩阵**记录点对之间的距离，对角线初值为 $0$，表示不走任何边；二者不是同一张表。

### 单源最短路径：Dijkstra 算法

#### 算法思想

先只考虑**所有边权都非负**的图。我们从 $0$ 出发，手里有一条直达 $5$ 的线路，长度为 $100$。现在知道的是「最多花 $100$ 就能到」，还不能说「至少要花 $100$」。说不定经别处中转能少花一些。

如果我们把每条路线都从头试一遍，许多相同的路段就要反复计算。其实，两条路都走到 $u$，接下来都想走同一条 $u\to v$，那么到 $u$ 较长的那条路无论如何也不会更占便宜。我们给每个顶点只记下目前找到的最短路线长度，称为**暂定距离**，再记下走这条路时最后是从哪里来的。

例如，确定到 $u$ 最少花 $10$，而 $u\to v$ 的边权为 $50$，我们就找到了花 $60$ 到 $v$ 的走法。如果原来记的是 $100$，就把它改为 $60$，同时把 $v$ 的前驱改为 $u$。如果原来只要 $40$，就保持原样。这样沿一条边尝试缩短距离，称为**松弛**。

#### 哪个暂定距离可以不再改了

起初只有源点 $s$ 的距离是 $0$，其余都是 $\infty$。因为边权非负，绕多远也不可能比原地不动更短，所以先确定 $s$，用它的出边做一轮松弛。假如三条直达线路分别长 $10,30,100$，现在就能确定长度 $10$ 的那条已经最短了。任何绕道的走法，光是离开源点就至少要花 $10$，后面也没有哪一步能把已经花掉的费用减回来。

Dijkstra 算法每轮都做同样的选择：**在还没有确定的顶点中，取暂定距离最小且有限的一个**。走到后面，直达线路已经变成了经过多次中转的路线，刚才的理由还成立吗？

用 $S$ 表示已经确定最短距离的顶点集合。自源点确定并完成第一次松弛起，每轮开始时我们都要保持下面两条性质，称为**循环不变量**：

- 对 $S$ 中的顶点，`distance` 已经是从 $s$ 出发的最短距离。
- 对还没确定的 $v$，`distance[v]` 是只允许用 $S$ 中的顶点作中转时，从 $s$ 到 $v$ 的最短距离。没有这样的路线就记为 $\infty$。

第一轮过后，$S$ 只有源点，去其他顶点只有直达边可用，两条性质都成立。现在选中了 $u$。假如有人说还有一条到 $u$ 的路线比 `distance[u]` 短，我们就请他沿这条路走，走到第一个不在 $S$ 里的顶点 $x$ 时停下来。这个 $x$ 也可能就是 $u$。

从 $s$ 到 $x$ 的这段前缀，除 $x$ 外的顶点都在 $S$ 中。它的中转点满足不变式的限制，所以这段前缀是 `distance[x]` 所代表的最小值的一个候选，`distance[x]` 不大于前缀长度。又因为边权非负，前缀不长于整条路线。既然整条路线比 `distance[u]` 短，就有 `distance[x] < distance[u]`，与选 $u$ 的规则矛盾。

因此 $u$ 的距离可以确定了。我们把它加入 $S$，再沿它通往未确定顶点的出边做松弛。

要检查第二条性质是否仍成立，可以看去往 $v$ 的最后一步。若这一步从以前就确定的顶点出发，那时我们就已经用它的最短距离试过这条边，重算不会更好。若从刚确定的 $u$ 出发，本轮正好会试到。这样我们就把允许多用一个中转点之后的所有可能都考虑到了。

刚确定的距离不大于其余暂定距离，再加上非负的边权，得到的新候选也不会比它小。所以确定距离的顺序是**非递减**的，零权边可能使相邻两轮的距离相等。

如果剩下的暂定距离全是 $\infty$，就连从 $S$ 迈向外面的第一步也找不到了。这时应当停下。Prim 遇到类似情形会换个根继续接线，但这里换根就等于改了乘客的出发地。

| 算法 | 选择下一个顶点时比较什么 | 要得到什么 |
| --- | --- | --- |
| Prim | 连接到树上的一条边的权值 | 总边权尽量小的生成树 |
| Dijkstra | 从固定源点走到该顶点的累计距离 | 源点到每个可达顶点的最短路径 |

#### 从一张距离表读出路线

![从顶点 0 出发的 Dijkstra 示例，突出到顶点 5 的最短路径](./data-structure-07-graph/graph-shortest-dijkstra.png)

图中顶点 $1$ 虽然有边通往 $2$，但没有任何从 $0$ 到 $1$ 的路线。以下从 $0$ 出发；每行表示确定该行顶点并完成松弛后的快照。`—` 表示没有前驱，距离和前驱均按顶点 $0,1,2,3,4,5$ 的顺序排列。

| 本轮确定 | 距离 | 前驱 |
| --- | --- | --- |
| 初始化 | $(0,\infty,\infty,\infty,\infty,\infty)$ | `(—, —, —, —, —, —)` |
| $0$ | $(0,\infty,10,\infty,30,100)$ | `(—, —, 0, —, 0, 0)` |
| $2$ | $(0,\infty,10,60,30,100)$ | `(—, —, 0, 2, 0, 0)` |
| $4$ | $(0,\infty,10,50,30,90)$ | `(—, —, 0, 4, 0, 4)` |
| $3$ | $(0,\infty,10,50,30,60)$ | `(—, —, 0, 4, 0, 3)` |
| $5$ | $(0,\infty,10,50,30,60)$ | `(—, —, 0, 4, 0, 3)` |

先遮住表中确定 $2$ 之后的几行。现在去 $3$ 有一条长 $60$ 的路，去 $4$ 只要 $30$。因此下一轮先确定 $4$，不能因为刚从 $2$ 找到了 $3$ 就接着走到 $3$。这次等待确实有用：从 $4$ 转去 $3$，只要 $30+20=50$，连去 $5$ 的报价也从 $100$ 降到了 $90$。

接下来确定 $3$，又把到 $5$ 的距离改成 $50+10=60$。表中 $5$ 的前驱随之从 $0$ 换成 $4$，最后换成 $3$。从终点沿前驱倒查，依次读到 $5,3,4,0$，反转就是图中突出显示的 $0\to4\to3\to5$。每个前驱都比它所指引的终点更早确定，所以即使有零权边，倒查也不会转圈。

#### 如果最后一段能把费用减回来

![负权边破坏 Dijkstra 贪心选择的反例](./data-structure-07-graph/graph-shortest-negative.png)

负权边会破坏「前缀不长于整条路线」这个条件。图中从 $A$ 出发，Dijkstra 会先以距离 $2$ 确定 $B$，再以距离 $4$ 确定 $C$；等到以距离 $8$ 确定 $D$ 时，才发现经 $D$ 到 $B$ 的长度其实是 $8-7=1$，到 $C$ 的最短长度也只有 $1+2=3$。图中没有环，错误只由一条负权边造成。

#### 接口约定

- `graph_dijkstra` 读取已经构建的邻接矩阵，写入调用者提供的 `GraphDijkstra`。源点下标越界或图中有任意负权边时返回 `false`，且不修改输出；负权边是否从源点可达不影响这一检查。
- 成功后，仅下标在 `[0, vertex_count)` 内的结果有效。不可达距离为 `GRAPH_INF`。不可达顶点和源点的前驱为 `-1`；其余顶点的前驱是路径上紧邻其前的顶点。距离相等时保留先找到的路线，不枚举所有最短路径。
- `graph_dijkstra_path` 接受成功计算的结果和合法的终点下标，向调用者提供的、至少能容纳 `GRAPH_CAPACITY` 个顶点的数组写入路径，返回顶点个数。源点到自身返回 `1`，不可达则返回 `0` 且不写数组。

#### 代码实现

源点自身从距离 $0$ 开始，其余顶点暂记不可达。算法首轮确定源点并向外松弛，所得状态与直接用源点一行的边权初始化相同。`GRAPH_INF` 只用来标记不存在的边或路线，从不参加加法。在本章的顶点容量和边权范围内，有限候选距离可用 `int64_t` 精确表示。

```c
typedef struct
{
    int vertex_count;
    int source;
    int64_t distance[GRAPH_CAPACITY];
    int predecessor[GRAPH_CAPACITY];
} GraphDijkstra;

static int graph_path_from_predecessors(int source, int target, const int predecessor[], int path[])
{
    int length = 0;
    for (int vertex = target; vertex != source; vertex = predecessor[vertex])
        path[length++] = vertex;
    path[length++] = source;

    for (int i = 0, j = length - 1; i < j; ++i, --j)
    {
        int vertex = path[i];
        path[i] = path[j];
        path[j] = vertex;
    }
    return length;
}

bool graph_dijkstra(const GraphMatrix *graph, int source, GraphDijkstra *result)
{
    int n = graph->vertex_count;
    if (source < 0 || source >= n)
        return false;
    for (int i = 0; i < n; ++i)
    {
        for (int j = 0; j < n; ++j)
            if (graph->weight[i][j] < 0)
                return false;
    }

    result->vertex_count = n;
    result->source = source;
    bool settled[GRAPH_CAPACITY] = {false};
    for (int v = 0; v < n; ++v)
    {
        result->distance[v] = GRAPH_INF;
        result->predecessor[v] = -1;
    }
    result->distance[source] = 0;

    for (int round = 0; round < n; ++round)
    {
        int u = -1;
        int64_t best = GRAPH_INF;
        for (int v = 0; v < n; ++v)
        {
            if (!settled[v] && result->distance[v] < best)
            {
                best = result->distance[v];
                u = v;
            }
        }
        if (u == -1)
            break;
        settled[u] = true;

        for (int v = 0; v < n; ++v)
        {
            int64_t weight = graph->weight[u][v];
            if (!settled[v] && weight != GRAPH_INF)
            {
                int64_t candidate = best + weight;
                if (candidate < result->distance[v])
                {
                    result->distance[v] = candidate;
                    result->predecessor[v] = u;
                }
            }
        }
    }
    return true;
}

int graph_dijkstra_path(const GraphDijkstra *result, int target, int path[GRAPH_CAPACITY])
{
    if (result->distance[target] == GRAPH_INF)
        return 0;
    return graph_path_from_predecessors(result->source, target, result->predecessor, path);
}
```

#### 复杂度分析

设 $n$ 为顶点数，$m$ 为边数。矩阵实现每轮花 $O(n)$ 选点，再用 $O(n)$ 扫描一行作松弛。非负权输入的矩阵预检也是 $\Theta(n^2)$，所以成功计算总时间为 $\Theta(n^2)$；距离、前驱和标记数组占用 $\Theta(n)$ 空间，不计输入矩阵。恢复一条含 $\ell$ 个顶点的路径需要 $\Theta(\ell)$ 时间，除输出数组外只需常数空间。

若图很稀疏，邻接表只扫描实际存在的边，用支持更新键值的二叉堆按暂定距离选点，可将时间降为 $O((n+m)\log n)$。而在稠密图上，扫描实现没有堆操作的对数开销，也直接适配邻接矩阵。

### 全源最短路径：Floyd–Warshall 算法

带「选读」的小节在初读时可以跳过，课程通常只要求图中没有负权环的情形。

#### 算法思想

如果每天都要回答任意两地之间的路线问题，我们可以先算好一整张表。非负权图可以轮流把每个顶点当源点，各做一次 Dijkstra。还有一种想法：既然许多路线都可能在同一个地方换车，我们能不能每次选一个换车地点，同时试着改进所有起点和终点之间的距离？

比如，原本从 $c$ 不能直达 $b$，但 $c$ 到 $a$ 要 $3$，$a$ 到 $b$ 要 $4$。一旦允许在 $a$ 中转，我们就能把 $c$ 到 $b$ 的距离从 $\infty$ 改成 $7$。下一轮再开放一个中转点时，前后两段都可以直接查刚算好的表，哪怕其中一段已经在 $a$ 换过车了。

Floyd–Warshall 算法把这个过程分成 $n$ 轮，每轮用上一轮已经求出的结果解决范围更大的问题。这是**动态规划**的一种做法。这里逐步放宽的是「哪些顶点可以作中转」，并不限制从哪里出发、在哪里下车。

把顶点编号为 $0$ 到 $n-1$。用 $D^{(k)}[i][j]$ 表示只允许前 $k$ 个顶点（编号 $0$ 到 $k-1$）作内部顶点时，从 $i$ 到 $j$ 的最短距离。$D^{(0)}$ 不允许中转，除了对角线上原地不动的 $0$，只能填直达边权，没有直达边就填 $\infty$。

先假定没有总权值为负的环。若一条路线重复经过同一顶点，就把中间绕的那一圈删掉。那一圈的权值非负，删掉不会使路线变长。因此在最短路线中，总能选出一条不重复绕圈的。

现在允许用编号 $k$ 的顶点中转。这样的最短路线若不用 $k$ 中转，旧表里就有答案。若用了，在唯一一次经过 $k$ 的地方把它拆开，两段的内部顶点仍然只用前 $k$ 个编号，各自都能从旧表查到最短距离。若有一段还能缩短，拼起来整条路也能缩短。因此只需比较下面两项：

$$
D^{(k+1)}[i][j]
=\min\bigl(D^{(k)}[i][j],\ D^{(k)}[i][k]+D^{(k)}[k][j]\bigr).
$$

右边第二项只有在前后两段都可达时才参与比较。完成这一轮，整张表就都允许用 $k$ 作中转了。等 $n$ 轮结束，所有顶点都可以中转，也就没有限制了。

#### 为什么先选中转点，再枚举起点和终点

假设图中只有 $0\to3\to2\to1$ 这三条弧。若先固定起点 $0$、终点 $1$，把中转点试一遍就不再回头，试 $2$ 时还不知道 $0$ 能到 $2$，试 $3$ 时也不知道 $3$ 能到 $1$。这一格就会一直错写成 $\infty$。

把 $k$ 放在最外层，情况就不同了。允许 $2$ 中转的那一轮会算出 $3\to2\to1$。等到允许 $3$ 中转，前一轮的结果已经备好，$0$ 到 $1$ 就能接通了。

公式写了新旧两张表，实现却只用一张。因为没有负权环时 $D^{(k)}[k][k]=0$，从 $i$ 到 $k$ 再原地停留，长度仍是 $D^{(k)}[i][k]+0$。同理，从 $k$ 到 $j$ 的距离也不会在这一轮改变。其他格子需要反复读取的正是这两组数，所以可以放心地原地更新。

![Floyd 示例：a、b、c 之间带权的有向边](./data-structure-07-graph/graph-shortest-floyd.png)

图中 $a\to c$ 有一条权值为 $11$ 的直达边，而 $c\to b$ 没有直达边。依次放开 $a,b,c$ 作中转，距离表如下。表中每组三元组都是该行到 $a,b,c$ 的距离。

| 允许作中转的顶点 | $a$ 行 | $b$ 行 | $c$ 行 |
| --- | --- | --- | --- |
| 无 | $(0,4,11)$ | $(6,0,2)$ | $(3,\infty,0)$ |
| $a$ | $(0,4,11)$ | $(6,0,2)$ | $(3,7,0)$ |
| $a,b$ | $(0,4,6)$ | $(6,0,2)$ | $(3,7,0)$ |
| $a,b,c$ | $(0,4,6)$ | $(5,0,2)$ | $(3,7,0)$ |

放开 $a$ 后，$c$ 可以经 $a$ 到 $b$，长度是 $3+4=7$。放开 $b$ 后，$a$ 到 $c$ 改走 $a\to b\to c$，长度是 $4+2=6$；最后，$b$ 到 $a$ 也从直达的 $6$ 改为 $2+3=5$。

#### 怎样知道最后一步从哪里来

`predecessor[i][j]` 记的是从 $i$ 出发到 $j$ 时，紧挨着 $j$ 的前一个顶点。在图中的 $a$ 行，查 $c$ 的前驱得到 $b$，再查 $b$ 的前驱得到 $a$。把读到的顶点反过来，就得到 $a\to b\to c$。

这次最后开放的中转点恰好也是前驱，能不能每次改进距离时都直接记下 $k$？再看 $0\to3\to2\to1$。最后放开的是 $3$，但从 $3$ 到 $1$ 还要经过 $2$。如果把 $1$ 的前驱写成 $3$，恢复出来的路径上就会多出一条根本不存在的 $3\to1$。

新路线的最后一步属于从 $k$ 到 $j$ 的后半段，因此要把 `predecessor[k][j]` 复制到 `predecessor[i][j]`。刚才的例子里，复制过来的正是 $2$。

#### 选读：负权环与不可达

一条负权边未必妨碍我们找到最短路径。真正的问题是能否反复利用它，让每走一圈的总花费都比上一圈更少。总权值为负的环叫作**负权环**。这里允许比较重复经过顶点的路线；若限定顶点不得重复，那是另一个问题。

设 $0\to1$ 的权值为 $2$，$1\to2$ 为 $-4$，$2\to1$ 为 $1$，$2\to3$ 为 $5$，顶点 $4$ 孤立。从 $0$ 一路走到 $3$，长度是 $2-4+5=3$。如果在 $1$ 处先绕一圈 $1\to2\to1$，这圈长 $-4+1=-3$，整条路就只长 $0$。绕两圈长 $-3$，绕三圈长 $-6$。无论报出多小的数，再多绕几圈总能更小，所以这里没有一条最短路线。

不过，从 $0$ 出发虽然能走到环上，绕完却回不到 $0$，因此 $0$ 到自身的距离仍为 $0$。至于 $0$ 到 $4$，连一条走法也没有。我们要把这三种答案区分开：

| 点对状态 | 含义 | 距离表示 |
| --- | --- | --- |
| 不可达 | 一条路线也没有 | $+\infty$，`GRAPH_INF` |
| 有限最短距离 | 有路线，而且存在一条达到最小值 | 实际整数，可以为负、零或正 |
| 受负权环影响 | 有路线，但长度可任意减小 | $-\infty$，`GRAPH_NEG_INF` |

计算结束后，先沿对角线找 `distance[k][k] < 0` 的位置。原地不动只要 $0$，现在居然还能更小，说明从 $k$ 出发能沿一条总权为负的路线回到 $k$。再看第 $k$ 列，找出能到 $k$ 的起点 $i$；看第 $k$ 行，找出从 $k$ 能到的终点 $j$。这些 $(i,j)$ 才能利用这条路线反复绕行。对每个负对角元素都这样做，就不用把整张表判为无效。

在无向图中，一条负权边就可以来回走。按本节的处理方法，它相当于两条反向弧构成的负权环。若只问**单源**问题，Bellman–Ford 算法也可以检测从源点可达的负权环。不过，任何算法都不能给受影响的点对找出一条有限的最短路径。

#### 接口约定

- `graph_floyd` 读取已经构建的邻接矩阵，写入调用者提供的 `GraphFloyd`，接受非负或负权边。仅 `[0, vertex_count)` 范围内的行、列有效；上表的三个结果状态直接通过 `distance[i][j]` 区分。只有有限且两端不同的点对有可用的前驱；其余前驱为 `-1`。
- `graph_floyd_path` 接受计算后的结果和合法的起点、终点，并向至少能容纳 `GRAPH_CAPACITY` 个顶点的输出数组写入一条最短路径。返回路径中的顶点个数；有限的同点查询返回 `1`。不可达或受负权环影响时返回 `0` 且不写数组。距离相等时不替换路线。
- 两种算法都不分配堆存储。计算距离和之前先排除 `GRAPH_INF`。本章顶点容量和边权范围保证简单路径、简单环以及两段这类路线的权值和都能由 `int64_t` 精确表示，且不会与两个无穷标记重合。

#### 选读：为什么距离相加不会溢出

简单路径的边数有限，可是有负权环时，原地更新可能把已经绕过几圈的两段路再拼到一起。暂存的负数会越来越小。先做加法再检查结果就太迟了，因为有符号整数的加法本身就可能已经溢出。

因此在计算 $a+b$ 前，若 $b<0$，我们先比较 $a$ 和 `INT64_MIN - b`。若 $a$ 更小，结果就记作 `INT64_MIN`。正数方向同样先检查，达到 `GRAPH_INF` 就不把这次和当作有限候选。

截断会不会误报负权环？把过小的负数改为 `INT64_MIN`，只会把记录值往上抬。每一个非 `GRAPH_INF` 的记录，背后都有一条实际长度不大于记录值的路线。哪怕经过截断，对角线只要是负的，就确实存在一条负权闭合路线。

反过来，可达总能用一条简单路径说明，负权环也总能找到一个简单的负权环来说明。这些路线的长度都在表示范围内。沿递推式把它们拆成两段，表中两段的记录都不会大于对应的实际长度，合起来即使向下越界、截回 `INT64_MIN`，也不会大于这条可表示的路线长度。因此不会漏掉可达性或负权环。到最后的标记阶段，我们才统一用 `GRAPH_NEG_INF` 表示受影响的点对，并清除它们的前驱。

#### 代码实现

```c
#define GRAPH_NEG_INF INT64_MIN

typedef struct
{
    int vertex_count;
    int64_t distance[GRAPH_CAPACITY][GRAPH_CAPACITY];
    int predecessor[GRAPH_CAPACITY][GRAPH_CAPACITY];
} GraphFloyd;

static int64_t graph_distance_add(int64_t a, int64_t b)
{
    if (b > 0 && a >= GRAPH_INF - b)
        return GRAPH_INF;
    if (b < 0 && a < INT64_MIN - b)
        return INT64_MIN;
    return a + b;
}

void graph_floyd(const GraphMatrix *graph, GraphFloyd *result)
{
    int n = graph->vertex_count;
    result->vertex_count = n;
    for (int i = 0; i < n; ++i)
    {
        for (int j = 0; j < n; ++j)
        {
            int64_t weight = graph->weight[i][j];
            result->distance[i][j] = i == j ? 0 : weight;
            result->predecessor[i][j] = i != j && weight != GRAPH_INF ? i : -1;
        }
    }

    for (int k = 0; k < n; ++k)
    {
        for (int i = 0; i < n; ++i)
        {
            if (result->distance[i][k] == GRAPH_INF)
                continue;
            for (int j = 0; j < n; ++j)
            {
                int64_t right = result->distance[k][j];
                if (right != GRAPH_INF)
                {
                    int64_t candidate = graph_distance_add(result->distance[i][k], right);
                    if (candidate < result->distance[i][j])
                    {
                        result->distance[i][j] = candidate;
                        result->predecessor[i][j] = result->predecessor[k][j];
                    }
                }
            }
        }
    }

    bool negative_cycle[GRAPH_CAPACITY];
    for (int k = 0; k < n; ++k) negative_cycle[k] = result->distance[k][k] < 0;
    for (int k = 0; k < n; ++k)
    {
        if (!negative_cycle[k])
            continue;
        for (int i = 0; i < n; ++i)
        {
            if (result->distance[i][k] == GRAPH_INF)
                continue;
            for (int j = 0; j < n; ++j)
            {
                if (result->distance[k][j] != GRAPH_INF)
                {
                    result->distance[i][j] = GRAPH_NEG_INF;
                    result->predecessor[i][j] = -1;
                }
            }
        }
    }
}

int graph_floyd_path(const GraphFloyd *result, int source, int target, int path[GRAPH_CAPACITY])
{
    int64_t distance = result->distance[source][target];
    if (distance == GRAPH_INF || distance == GRAPH_NEG_INF)
        return 0;
    return graph_path_from_predecessors(source, target, result->predecessor[source], path);
}
```

标记前先记录哪些对角元素已经为负；标记过程中，`GRAPH_NEG_INF` 仍表示可达，所以用 `!= GRAPH_INF` 判断可达性不会被覆盖操作破坏。前驱只在严格缩短时改写；否则，连形如「经终点自身中转」的等长候选也可能覆盖有效前驱。

#### 复杂度分析

初始化处理 $\Theta(n^2)$ 个矩阵元素。逐轮松弛时，每个中间顶点最多处理 $n^2$ 个有序点对，最坏时间为 $\Theta(n^3)$；标记受负权环影响的点对也最多用 $O(n^3)$ 时间。距离和前驱矩阵占用 $\Theta(n^2)$ 空间，除此之外只需 $O(n)$ 的负对角元素标记。恢复一条含 $\ell$ 个顶点的路径仍需 $\Theta(\ell)$ 时间和常数额外空间。

## 拓扑排序

### AOV 网与拓扑序

假如选修数据结构之前必须学完程序设计和离散数学，我们把这两门课分别用一支箭头连到数据结构。若照刚才找路线的想法，任选一条路走到数据结构就算到达，我们可能只修完了程序设计。这里两支箭头的意思却是两门课**都得先修完**。

用顶点表示活动，用有向边 $u\to v$ 表示必须完成 $u$ 才能开始 $v$，这样的图叫作 **AOV 网**（Activity on Vertex）。我们想把全部活动各写一次，排成一行，让每支箭头都从左指向右。满足这一条件的序列称为**拓扑序**，求出这样一个序列的过程称为**拓扑排序**。

箭头只规定先后，不要求两门课紧挨着上。反过来，排在一起的两门课也未必有先修关系。课程编号和边权都不能代替这些先后约束。

![菱形依赖图和含有向环的依赖图](./data-structure-07-graph/graph-dag-aov.png)

左图中 $B$ 和 $C$ 只需在 $A$ 之后、$D$ 之前，不必规定两者的先后，所以 $A,B,C,D$ 与 $A,C,B,D$ 都可行。右图中 $B\to C\to D\to B$ 要求 $B$ 排在自己之前，因此即使能先排出 $A$，也不存在完整的拓扑序。能否排出所有顶点，恰好可以用来判断依赖关系中是否存在有向环。无有向环的有向图称为**有向无环图**（DAG）。

### Kahn 算法

#### 算法思想

我们先给每门课列一张还没修完的先修课清单。清单空了，这门课就可以排进日程。每排完一门课，就从其他课程的清单上划掉它。有些清单原来只剩这一项，现在也空了。

要判断清单是否为空，只需记下每张清单还剩几项。这个数正是顶点在**剩余图**中的入度。至于从哪些清单里划掉 $u$，顺着 $u$ 的出边就能找全，没必要每次都去翻所有清单。

这就是 Kahn 算法。我们先统计所有顶点的入度，把入度为 $0$ 的顶点放入候选集合。每次取出一个候选 $u$ 写进结果，就沿每条 $u\to v$ 把 $v$ 的剩余入度减 $1$。只有刚好减到 $0$ 的 $v$ 才新加入候选集合。这样做相当于删掉 $u$ 及其出边，原图却一笔也不用改。

![八顶点依赖图，双圈标出初始候选 a 和 b](./data-structure-07-graph/graph-dag-topological.png)

图中 $g$ 有 $a,b,d$ 三个前驱。即使 $a,b$ 已输出，只要 $d$ 没输出，$g$ 的剩余入度仍是 $1$。若候选按先进先出处理，以顶点字母顺序选取初始候选：

| 本轮输出 | 未输出顶点的剩余入度（顶点:入度） | 队列（队头在左） |
| --- | --- | --- |
| — | a:0 b:0 c:1 d:1 e:2 f:2 g:3 h:1 | a, b |
| a | b:0 c:0 d:1 e:2 f:2 g:2 h:1 | b, c |
| b | c:0 d:1 e:2 f:2 g:1 h:0 | c, h |
| c | d:0 e:2 f:2 g:1 h:0 | h, d |
| h | d:0 e:2 f:1 g:1 | d |
| d | e:1 f:1 g:0 | g |
| g | e:1 f:0 | f |
| f | e:0 | e |
| e | — | 空 |

看输出 $c$ 后的队列。$d$ 刚刚具备条件，$h$ 却已经等了一轮，所以队列先取 $h$。最后得到 $a,b,c,h,d,g,f,e$。如果换成栈，初始先压 $a$ 再压 $b$，第一步先取出的就是 $b$。随后刚压入的 $h$ 又会排在 $a$ 前面，结果为 $b,h,a,c,d,g,f,e$。

#### 队列空了，是排完了还是排不下去了

最后一行队列为空，旁边的未输出顶点也空了，这才是成功。假设还有顶点没排，队列却空了。此时每个剩余顶点都至少有一个还没排的前驱。任选一个顶点，逆着箭头找前驱，再找前驱的前驱，一直都能往下找。顶点只有有限个，迟早要再次碰到同一个顶点。把中间这段顺着箭头读回来，就是一个有向环。

反过来，有向环上的每个顶点都要等环上的前一个顶点，没有谁能第一个进队。因此，能输出所有顶点当且仅当图里没有有向环。未输出的却不一定都在环上。例如 $B\to C\to B$ 之外再接 $C\to D$，$D$ 不在环上，也会因为一直等不到 $C$ 而留下来。

现在也能判断拓扑序是否唯一。对于 DAG，若某轮有两个候选，它们都没有剩余前驱，先取哪一个都符合要求。删掉任何一个都不会制造环，所以两种选法最终都能排完，得到两个不同的拓扑序。若每轮都只有一个候选，第一项、第二项直到最后一项都没有选择的余地，拓扑序就唯一了。

#### 接口约定

`graph_topological_kahn` 接收构建成功的 `GraphList`、候选容器种类及调用者提供的 `order` 数组（至少容纳 `vertex_count` 项）。返回 `true` 时，数组中依次存放完整拓扑序；无向图或含有向环时返回 `false`，不保证输出数组内容。空有向图的拓扑序为空；孤立顶点也必须进入拓扑序。算法不修改图，不使用边权，不分配堆内存。

#### 代码实现

```c
typedef enum
{
    GRAPH_TOPO_QUEUE,
    GRAPH_TOPO_STACK
} GraphTopoFrontier;

bool graph_topological_kahn(const GraphList *graph, GraphTopoFrontier frontier, int order[])
{
    if (!graph->directed)
        return false;

    int indegree[GRAPH_CAPACITY] = {0};
    int pending[GRAPH_CAPACITY];
    int n = graph->vertex_count;

    for (int u = 0; u < n; ++u)
        for (int i = graph->first[u]; i != -1; i = graph->arcs[i].next)
            ++indegree[graph->arcs[i].to];

    int front = 0;
    int end = 0;
    for (int u = 0; u < n; ++u)
        if (indegree[u] == 0)
            pending[end++] = u;

    int count = 0;
    while (front < end)
    {
        int u = frontier == GRAPH_TOPO_STACK ? pending[--end] : pending[front++];
        order[count++] = u;
        for (int i = graph->first[u]; i != -1; i = graph->arcs[i].next)
        {
            int v = graph->arcs[i].to;
            if (--indegree[v] == 0)
                pending[end++] = v;
        }
    }
    return count == n;
}
```

每个顶点只可能成为候选一次，所以线性队列无需回绕。栈模式中 `front` 始终为 $0$，`end` 是栈内元素数；队列模式中 `[front, end)` 是还未取出的区间。两种模式都只在末端加入候选。

#### 复杂度分析

用邻接表先扫一遍所有出边统计入度，再扫描每个已输出顶点的出边；每个顶点至多进出候选容器一次。时间为 $\Theta(|V|+|E|)$，除输出外的辅助空间为 $O(|V|)$。

换成邻接矩阵时，初始化要扫描整个有效矩阵：每遇到一个 `weight[u][v] != GRAPH_INF`，就累加入度 `indegree[v]`。输出 $u$ 后扫描矩阵第 $u$ 行更新入度。这里不能用权值是否非零判断弧是否存在，权值为 $0$ 的边仍然是一条依赖。总时间为 $\Theta(|V|^2)$，辅助空间仍为 $O(|V|)$（不计矩阵本身）。

### 深度优先搜索的逆完成序

#### 算法思想

Kahn 算法每次找一个「可以排在最前面」的顶点。如果手里已经有了 DFS 的遍历过程，能不能直接用它来排课？

仍看上图，从 $a$ 沿 $a\to c\to d$ 往下走，在 $d$ 处先看 $e$，再看 $g$。等我们遇到 $g$ 时，$b$ 还没见过。沿出边走只能知道「我能去哪里」，并不能知道「还有谁也能到那里」。如果一发现 $g$ 就把它写进日程，$b\to g$ 这项约束就违反了。

换个时刻来记。从 $d$ 进入 $e$ 后，$e$ 没有出边，立刻就能返回。此时把 $e$ 放在日程的最后一格很合适，因为没有活动需要排在它后面。等 $d$ 的所有后继都已经安排好，再把 $d$ 放在它们前面。我们把一个顶点检查完全部出边、即将退出递归的时刻称为它的**完成**时刻。

| 阶段 | 该阶段的发现顺序 | 该阶段的完成顺序 |
| --- | --- | --- |
| 从 $a$ 开始 | a, c, d, e, g, f | e, f, g, d, c, a |
| 再从 $b$ 开始 | b, h | h, b |

从 $a$ 返回后还要从未访问的 $b$ 开始第二棵 DFS 树。两行完成顺序先接起来是 $e,f,g,d,c,a,h,b$，再把**整个序列**倒过来，得到 $b,h,a,c,d,g,f,e$。若只把每行分别反转，$b$ 仍会排在 $g$ 后面。这里的结果恰好和栈版 Kahn 相同，一般不要求相同。

还有一种情况要当心。从 $b$ 看到已经完成的 $g$，我们可以放心地把 $b$ 排在它前面。但假如沿着 $a\to c\to d$ 走到 $d$，又看到一条指回 $a$ 的边，此时 $a$ 还在等 $d$ 返回，三者就互相等住了。

这两种情况用一个 `visited` 标记看都是「见过」。为了分清它们，检查 $u\to v$ 时，我们把 $v$ 分成三种状态：

| $v$ 的状态 | 含义 | 如何处理这条边 |
| --- | --- | --- |
| 未访问 | 尚未进入 DFS | 递归访问 $v$，使 $v$ 先于 $u$ 完成 |
| 访问中 | 递归尚未退出，$v$ 在当前调用链上 | 已有调用路径 $v\leadsto u$，再接 $u\to v$ 得到环 |
| 已完成 | 已退出递归 | $v$ 已经先于 $u$ 完成；继续检查其他出边 |

没有遇到「访问中」的顶点时，不管是先递归进入 $v$，还是看到已经完成的 $v$，都有 $v$ 先于 $u$ 完成。反转后每条边的起点都排在终点前面，这正是拓扑序的要求。

如果有环，考虑环上最早被发现的顶点。它刚被发现时，环上其他顶点都还没访问。从它出发，沿环都能走到这些点，所以在它返回以前，环上指回它的那条边一定会被检查到（除非此前已发现别的环并退出）。此时它还在调用链上，正是「访问中」。这样我们就不会把带环图的一串完成记录误当成拓扑序。

#### 接口约定

`graph_topological_dfs` 与 Kahn 算法使用相同的图和输出约定；从编号小到大的未访问顶点启动 DFS，沿邻接表的顺序检查出边。发生失败后，已经写入的部分结果不是完整拓扑序。

#### 代码实现

```c
typedef enum
{
    TOPO_UNSEEN,
    TOPO_ACTIVE,
    TOPO_FINISHED
} TopoVisit;

static bool graph_topo_visit(const GraphList *graph, int u, TopoVisit state[], int order[],
                             int *next)
{
    state[u] = TOPO_ACTIVE;
    for (int i = graph->first[u]; i != -1; i = graph->arcs[i].next)
    {
        int v = graph->arcs[i].to;
        if (state[v] == TOPO_ACTIVE)
            return false;
        if (state[v] == TOPO_UNSEEN && !graph_topo_visit(graph, v, state, order, next))
            return false;
    }
    state[u] = TOPO_FINISHED;
    order[--*next] = u;
    return true;
}

bool graph_topological_dfs(const GraphList *graph, int order[])
{
    if (!graph->directed)
        return false;

    TopoVisit state[GRAPH_CAPACITY] = {TOPO_UNSEEN};
    int next = graph->vertex_count;
    for (int u = 0; u < graph->vertex_count; ++u)
        if (state[u] == TOPO_UNSEEN && !graph_topo_visit(graph, u, state, order, &next))
            return false;
    return true;
}
```

完成一个顶点时直接从数组尾部向前写，不需要先存完成序再反转。外层循环不能省略：从单个起点出发可能访问不到其他顶点，更可能漏掉另一部分图中的环。

#### 复杂度分析

用邻接表，在无环图中各顶点进入 DFS 一次，各边检查一次，时间为 $\Theta(|V|+|E|)$；遇到环可以提前退出。状态数组为 $O(|V|)$ 空间，递归深度最坏为 $|V|$（例如一条有向链），总辅助空间为 $O(|V|)$。换成邻接矩阵时，每次处理一个顶点都要逐列扫描相应行，在无环图中共花 $\Theta(|V|^2)$ 时间。

### 选读：缩点与分量间的拓扑排序

前面两种拓扑排序都要求整张图没有有向环。图中有环时，能不能先把循环依赖「打包」起来，只在包与包之间排先后？这一小节初读可以跳过。

![强连通分量及其缩点结果](./data-structure-07-graph/condensation.png)

左图中，从 $0$ 能到达所有顶点，但 $2$ 无法返回 $0$，所以有两个强连通分量：$\{0,1\}$ 和 $\{2\}$。如果忽略边的方向，就只有一个连通分量。这样得到的连通分量称为**弱连通分量**。

右图把每个强连通分量合并成一个顶点，只保留分量之间的弧，这一操作称为**缩点**。如果缩点后还有有向环，沿环上的弧就能走到其他分量；在每个分量内部，任意两点又都互相可达，所以可以从进入分量的顶点走到离开分量的顶点。这样，环上的所有顶点就能互相到达，原本就应该属于同一个强连通分量。因此缩点后的图没有有向环，可以对**分量之间**做拓扑排序，但分量内部的循环依赖并没有消除。

## 关键路径

### AOE 网中的事件与活动

知道先做什么、后做什么，还没法回答「最快哪天能完工」。我们来排一次厨房装修的日程。拆除旧厨房花 $2$ 天，此后有两组人可以同时开工。假设人员、设备等资源充足，两组人互不耽误。

| 拆除后可以同时进行的工作 | 所需天数 | 从开工时刻 $0$ 算起，最早何时做完 |
| --- | --- | --- |
| 现场依次做水电、贴砖、刷墙 | $3+4+2=9$ | $2+9=11$ |
| 工厂定制橱柜 | $15$ | $2+15=17$ |

到时刻 $11$，墙已经刷好了，橱柜还没运来。安装橱柜要等两边都完工，所以只能从时刻 $17$ 开始。安装花 $2$ 天，最后装台面花 $1$ 天，最快到时刻 $20$ 完工。

若只顺着现场施工这条线算，得到 $2+3+4+2+2+1=14$ 天，少算了等橱柜的 $6$ 天。若把两组人的工作时间都加起来，又把并行的时间算了两遍。真正决定工期的是较长的定制线，$2+15+2+1=20$ 天。

**AOE 网**（Activity on Edge）是以顶点表示事件、以有向边表示活动的带权 DAG。事件是里程碑，本身不耗时；活动 $u\to v$ 最早在事件 $u$ 发生后开始，其持续时间是边权 $w(u,v)$。所有进入 $v$ 的活动都结束后，事件 $v$ 才能发生。

| 容易混淆的地方 | AOV 网 | AOE 网 |
| --- | --- | --- |
| 顶点 | 活动，如「安装橱柜」 | 事件，如「可以安装橱柜」 |
| 有向边 | 活动之间的先后约束 | 具有持续时间的活动 |
| 典型问题 | 依赖是否可行，活动可按什么顺序安排？ | 工程最早何时完工，哪些活动不能延误？ |

只有一个入度为 $0$ 的**源点** $s$ 和一个出度为 $0$ 的**汇点** $t$ 时，两者分别表示整个工程的开始和结束。若原图有多个源点或汇点，就把它理解为一个允许各源点从时刻 $0$ 开始、必须等所有汇点完成的工程。等价地，可以加一个虚拟源点，以耗时 $0$ 的边连向每个原源点；再从每个原汇点连一条耗时 $0$ 的边到虚拟汇点。虚拟边只表达依赖，不是实际活动。这样，即使有互不相连的分支，也有一个统一的完工时刻。

### 事件时间与活动余量

#### 算法思想

#### 顺着箭头算，最早什么时候能动工

就像安装橱柜要等两边都准备好，若两项前置活动最早分别在时刻 $5$ 和 $6$ 完成，汇合事件最早只能在时刻 $6$ 发生。我们不妨在事件旁边先用铅笔写下 $5$。第二项活动算完，发现还得等到 $6$，就把 $5$ 擦掉，改成 $6$。

每条进入 $v$ 的边 $u\to v$ 都给出了一个「不能早于」的时刻：先等事件 $u$ 发生，再花 $w(u,v)$ 做完这项活动。沿拓扑序算到 $v$ 时，它的每个前驱都已经算过，所有要求也就到齐了。取其中最大的数，就得到事件 $v$ 的**最早发生时间** $V_e(v)$：

$$
V_e(s)=0,\qquad V_e(v)=\max_{u\to v}\bigl(V_e(u)+w(u,v)\bigr).
$$

从源点到 $v$ 的每条路径都有最后一步。把每种最后一步接到通往它的最长路径上，再取最大值，做的恰好就是上面这次计算。因此 $V_e(v)$ 是从源点到 $v$ 的最长路径长度，计的是边权之和，不是边数。

一条路径上的活动必须依次做完，所以任何日程都不能比最长的那条路还短。这个下界能达到吗？能。只要资源不受限，每个事件一发生，就把从它出发的活动全部启动。这样每个汇合处恰好等到最后一项前置活动完成，没有额外的等待。

所以最短工期 $T=V_e(t)$ 恰好等于**最长**的源汇路径的长度。达到这个长度的源汇路径称为**关键路径**。有多个原汇点时，$T$ 就是各原汇点最早发生时间的最大值。

#### 逆着箭头算，最迟什么时候必须动工

装修时，刷墙最早在时刻 $11$ 结束，但只要不晚于 $17$，安装就不会受影响。若想知道最迟什么时候开始刷墙，就要从 $17$ 往回扣掉刷墙的 $2$ 天，得到 $15$。

如果事件 $u$ 之后有两个活动，一个耗时 $2$、必须在时刻 $8$ 前或恰在 $8$ 完成，另一个耗时 $3$、必须在时刻 $10$ 前或恰在 $10$ 完成，我们就会得到两个期限：$8-2=6$ 和 $10-3=7$。若选 $7$，第一项要到 $9$ 才能完成，已经晚了。这次要取的是较小的 $6$。

从完工时刻 $T$ 出发，沿逆拓扑序计算，每次都能先知道所有后继的期限。把不推迟工期的**最迟发生时间**记为 $V_l$，就有

$$
V_l(t)=T,\qquad V_l(u)=\min_{u\to v}\bigl(V_l(v)-w(u,v)\bigr).
$$

有多个原汇点时，假如两个分支最早分别在 $11$ 和 $17$ 结束，工程要求的是都在 $17$ 之前或恰在 $17$ 结束。若把第一支的期限也写成 $11$，就平白抹掉了 $6$ 个时间单位的宽裕。因此各原汇点的 $V_l$ 都从同一个 $T$ 开始反推。各源点的 $V_e$ 则都从 $0$ 开始，无须真的存入虚拟顶点和虚拟边。

#### 从事件的时间算出活动的余量

接下来我们只看一条活动 $a=(u,v)$。要尽早开始，就看左端的 $u$ 什么时候能发生。要尽量晚开始，就看右端的 $v$ 最晚能等到什么时候，给活动本身留出 $w(u,v)$ 的时间。把这两个开始时刻分别记为 $e(a)$ 和 $l(a)$，相减就是能往后挪的时间：

$$
e(a)=V_e(u),\qquad l(a)=V_l(v)-w(u,v),\qquad \operatorname{slack}(a)=l(a)-e(a).
$$

$\operatorname{slack}(a)$（**总时差**，也称时间余量）是活动 $a$ 相对其最早开始时间可推迟的上限，允许在不延期的前提下相应调整后续活动。不同活动的余量不是可以各自独立消耗的预算。例如一条支线有两个连续活动，各耗时 $2$，另一条并行线耗时 $5$；前一条支线两项活动的总时差都是 $1$，却不能各自额外拖延 $1$ 而仍在时刻 $5$ 完工。

![六事件 AOE 网，粗箭头标出关键路径](./data-structure-07-graph/graph-dag-critical.png)

先沿图中指向 $v_4$ 的两支箭头算。来自 $v_2$ 的活动最早在 $3+2=5$ 完成，来自 $v_3$ 的活动最早在 $2+4=6$ 完成。这就是刚才把 $5$ 擦掉改成 $6$ 的情形。再往右，$v_6$ 要等从 $v_3,v_4,v_5$ 来的三项活动，最早发生时间为 $\max(2+3,6+2,6+1)=8$。

反过来，先在 $v_6$ 写下截止时刻 $8$。$v_4$ 之后还要做 $2$ 个时间单位的工作，最迟必须在 $6$ 发生。再退到 $v_3$，若走 $v_4$ 要留出 $4$，若直达 $v_6$ 要留出 $3$。两项都不能耽误，所以 $V_l(v_3)=\min(6-4,8-3)=2$。下表第一行时间顺着箭头算，第二行逆着箭头算。

| 事件 | $v_1$ | $v_2$ | $v_3$ | $v_4$ | $v_5$ | $v_6$ |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| $V_e$ | 0 | 3 | 2 | 6 | 6 | 8 |
| $V_l$ | 0 | 4 | 2 | 6 | 7 | 8 |

用事件表算活动时，试着先填 $a_6$ 这一列。它从 $v_3$ 通向 $v_6$，最早在 $2$ 开始，最迟在 $8-3=5$ 开始，余量就是 $5-2=3$。按同样的办法逐边填写：

| 活动 | $a_1$ | $a_2$ | $a_3$ | $a_4$ | $a_5$ | $a_6$ | $a_7$ | $a_8$ |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| $e$ | 0 | 0 | 3 | 3 | 2 | 2 | 6 | 6 |
| $l$ | 1 | 0 | 4 | 4 | 2 | 5 | 6 | 7 |
| $l-e$ | 1 | 0 | 1 | 1 | 0 | 3 | 0 | 1 |

时间余量为 $0$ 的活动称为**关键活动**。从表中圈出 $a_2,a_5,a_7$，在图上沿这三条边走，正好得到关键路径 $v_1\to v_3\to v_4\to v_6$，总工期为 $8$。

再看 $a_6$。它的两个端点都有 $V_e=V_l$，这样的事件称为**关键事件**。可是 $v_3$ 到 $v_6$ 之间有 $8-2=6$ 个时间单位，$a_6$ 只占了 $3$ 个，另 $3$ 个完全可以等。这说明两端的事件都不能推迟，夹在中间的活动却未必关键。

为什么检验边的总时差就够了？从 $v$ 到汇点的最长一段需要 $T-V_l(v)$，因为反推时就是从 $T$ 里扣掉这段时间。于是所有经过 $a=(u,v)$ 的源汇路径中，最长的一条由三段接成：

$$V_e(u)+w(u,v)+\bigl(T-V_l(v)\bigr)=T-\operatorname{slack}(a).$$

前一段和后一段都能各自取到最长，而且在 DAG 中拼起来不会重复经过顶点，否则就出现了环。因此余量为零时，确实有一条长为 $T$ 的关键路径经过它。余量为正时，哪怕把前后两段都取到最长，整条路仍比 $T$ 短。

**关键路径可以有多条。** 例如 $s\to a\to t$ 上两个活动耗时 $2,3$，$s\to b\to t$ 上两个活动耗时 $4,1$，两条路径都长 $5$，四条边都关键。只将 $s\to a$ 缩短 $1$，工程仍要等另一条路径上的工作做完。要缩短工期，必须让每一条原关键路径都变短；若某个活动为多条路径共有，缩短它可以同时影响这些路径。改变持续时间后，原先较短的路径也可能成为新的关键路径，应重新计算。

#### 接口约定

- `graph_critical_schedule` 接收构建成功的 `GraphList` 及调用者提供的 `GraphSchedule` 输出对象。若图不是非空有向无环图，或存在负持续时间，则返回 `false`，不改写输出对象。允许持续时间为 $0$；只有一个事件且没有活动时工期为 $0$。路径至多经过 `GRAPH_CAPACITY - 1` 条边，累计时间使用 `int64_t`。
- 若有多个源点或汇点，按前述统一开始、统一结束的模型计算，不改变原图或顶点编号；结果只包含原图事件。成功时，`earliest` 和 `latest` 的有效区间均为 `[0, vertex_count)`，`duration` 是整个工程最短工期。
- `graph_activity_times` 接收成功求得的日程、活动的弧尾下标和该弧尾邻接表中的一条弧，返回其开始时间与总时差。调用者应确保三者对应同一次构图及计算；扫描出边时，弧尾就是当前顶点。`slack == 0` 即可识别关键活动。

#### 代码实现

下面的实现不实际添加虚拟源点、虚拟汇点或虚拟边，而是用初值和取最大值的操作表达同样的约束。正推前，所有顶点的最早发生时间都置为 $0$；源点没有入边，因此保留这个初值。正推时，取各汇点（没有出边的顶点）的最早发生时间的最大值作为工期 $T$。逆推时，每个顶点的最迟发生时间都从 $T$ 开始，再根据后继的限制取更小的值。汇点没有后继，因而保留共同的截止时刻 $T$。

```c
typedef struct
{
    int64_t earliest[GRAPH_CAPACITY];
    int64_t latest[GRAPH_CAPACITY];
    int64_t duration;
} GraphSchedule;

typedef struct
{
    int64_t earliest_start;
    int64_t latest_start;
    int64_t slack;
} GraphActivityTimes;

bool graph_critical_schedule(const GraphList *graph, GraphSchedule *schedule)
{
    int n = graph->vertex_count;
    int order[GRAPH_CAPACITY];
    if (n == 0 || !graph_topological_kahn(graph, GRAPH_TOPO_QUEUE, order))
        return false;

    int64_t earliest[GRAPH_CAPACITY] = {0};
    int64_t duration = 0;
    for (int k = 0; k < n; ++k)
    {
        int u = order[k];
        if (graph->first[u] == -1 && earliest[u] > duration)
            duration = earliest[u];

        for (int i = graph->first[u]; i != -1; i = graph->arcs[i].next)
        {
            const GraphArc *arc = &graph->arcs[i];
            if (arc->weight < 0)
                return false;
            int64_t finish = earliest[u] + arc->weight;
            if (finish > earliest[arc->to])
                earliest[arc->to] = finish;
        }
    }

    schedule->duration = duration;
    for (int k = n; k > 0; --k)
    {
        int u = order[k - 1];
        int64_t latest = duration;
        for (int i = graph->first[u]; i != -1; i = graph->arcs[i].next)
        {
            const GraphArc *arc = &graph->arcs[i];
            int64_t start = schedule->latest[arc->to] - arc->weight;
            if (start < latest)
                latest = start;
        }
        schedule->earliest[u] = earliest[u];
        schedule->latest[u] = latest;
    }
    return true;
}

GraphActivityTimes graph_activity_times(const GraphSchedule *schedule, int from,
                                        const GraphArc *arc)
{
    int64_t earliest = schedule->earliest[from];
    int64_t latest = schedule->latest[arc->to] - arc->weight;
    return (GraphActivityTimes){earliest, latest, latest - earliest};
}
```

逆推时，所有后继的最迟时间都已写入；以 `duration` 为最迟时间的初值，对没有后继的顶点正好保留统一的截止时刻。持续时间非负，逆推所得的事件时间不会大于工期，也不会小于已经可行的最早时间。特别地，对每条边 $u\to v$，$V_l(v)\ge V_e(v)\ge V_e(u)+w(u,v)$，所以计算最迟开始时间时不会减出负值。

#### 复杂度分析

拓扑排序先给出一个可用的计算次序。正推和反推虽然方向相反，却都只需读出每个顶点的出边表一次。正推时把完成时间送给后继，反推时从同一批后继读回截止时刻。因此三遍各用 $O(|V|+|E|)$ 时间，成功时总时间为 $\Theta(|V|+|E|)$，除结果外的辅助空间为 $O(|V|)$。查询一条已经定位到的活动耗时 $\Theta(1)$；若只给两个端点，还须先查找弧尾的出边表。用邻接矩阵时，正、逆两遍都要扫描各行，时间为 $\Theta(|V|^2)$。

若只求一条关键路径，可从归一化后的源点起，反复选取总时差为 $0$ 的出边，直至汇点；若要枚举所有关键路径，就遍历由关键活动组成的子图中的所有源汇路径。多源多汇而未实际添加虚拟边时，起点取最迟时间为 $0$ 的原源点，终点取最早时间等于 $T$ 的原汇点。计算关键活动不要求枚举路径：每经过一个可以二选一、随后汇合的分支，路径数就可能翻倍，全部路径的输出量可能随图的规模指数增长。

### 工程工期的计算与调整

**题目。** 在下图的 AOE 网中，求最短工期及关键活动。以最短工期完成工程时，哪些活动可能与 $e$ 同时进行一段正长度的时间？哪个活动余量最大？若 $b$ 在时刻 $6$ 开始，工期不变时它最多能持续多久？若 $b$ 的持续时间不能改变，压缩哪个活动可以保持原工期？

![工程调整练习，边标注活动名称与持续时间](./data-structure-07-graph/graph-dag-exercise.png)

**思路。** 先别按编号从小到大填表。看顶点 $2$，除了从 $1$ 出发的 $b$，它还得等从 $4$ 出发的 $f$。如果算完 $1$ 就把 $2$ 的时间定成 $5$，等算到 $4$ 才会发现，$f$ 还没来得及做。

从源点 $1$ 开始，取拓扑序 $1,3,4,2,6,7,5$。下表的第二列从上往下算，算到汇点 $5$ 得到工期后，再从下往上填第三列。

| 事件 | 正推：最早能在何时发生 | 反推：最晚能等到何时 |
| --- | --- | --- |
| $1$ | $0$ | $\min(2-2,5-3,10-5)=0$ |
| $3$ | $0+2=2$ | $\min(5-3,8-1)=2$ |
| $4$ | $\max(0+3,2+3)=5$ | $\min(10-4,12-1,8-1,9-4)=5$ |
| $2$ | $\max(0+5,5+4)=9$ | $12-2=10$ |
| $6$ | $\max(2+1,5+1)=6$ | $9-1=8$ |
| $7$ | $\max(5+4,6+1)=9$ | $12-3=9$ |
| $5$ | $\max(9+2,5+1,9+3)=12$ | $12$ |

看 $7$ 这一行。从 $4$ 直接做 $m$ 要到 $9$ 才完成，绕经 $6$ 的两项活动反而在 $7$ 就能完成。事件 $7$ 必须等较慢的 $m$。再做完 $n$，得到最短工期 **$12$**。

接下来给每条边算一次最早和最迟开始时间。比如 $j$ 从 $4$ 出发，最早在 $5$ 开始。它到达的是 $5$ 号事件，期限为 $12$，自身只需 $1$，所以最迟在 $11$ 开始。

| 活动 | $a$ | $b$ | $c$ | $d$ | $e$ | $f$ | $g$ | $h$ | $j$ | $k$ | $m$ | $n$ |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 最早开始 | 0 | 0 | 2 | 0 | 2 | 5 | 5 | 6 | 5 | 9 | 5 | 9 |
| 最迟开始 | 0 | 5 | 7 | 2 | 2 | 6 | 7 | 8 | 11 | 10 | 5 | 9 |
| 总时差 | 0 | 5 | 5 | 2 | 0 | 1 | 2 | 2 | 6 | 1 | 0 | 0 |

余量最大的是 $j$，有 $6$ 个时间单位。余量为零的是 $a,e,m,n$，沿它们从 $1$ 走到 $5$，得到关键路径 $1\to3\to4\to7\to5$。

**谁能和 $e$ 同时做？** $e$ 必须从时刻 $2$ 做到 $5$。若各项都尽早开始，$b$ 从 $0$ 做到 $5$，$c$ 从 $2$ 做到 $3$，$d$ 从 $0$ 做到 $3$，所以 $b,c,d$ 都与 $e$ 有一段重叠。$a$ 恰在 $2$ 结束，只碰到一个端点，不算同时进行。其余活动都得等 $e$ 完成，推迟它们也不会产生重叠。

**若 $b$ 到时刻 $6$ 才开始呢？** 先看它的终点 $2$。从这里还要做耗时 $2$ 的 $k$，最迟在 $12-2=10$ 就得准备好。另一项前置活动 $f$ 最早在 $9$ 完成，来得及。因此留给 $b$ 的时间最多是 $10-6=4$，让它恰在 $10$ 完成也确实可行。

若 $b$ 仍需 $5$，就算其他工作全都提前做好，事件 $2$ 也只能等到 $11$。这时再去压缩 $f$ 没有用，得从 $2$ 之后想办法。把 $k$ 从 $2$ 压缩到 $1$，它就能在 $11$ 开始、$12$ 完成。原关键路径没有变短，工程仍恰好在 $12$ 完成。

整道题用邻接表做两遍拓扑递推，再逐边检查，时间为 $\Theta(n+m)$，除结果外的辅助空间为 $O(n)$，不必列出所有源汇路径。和找最短路线时一样，我们只留下了后面还要用的时间。不同的是，乘客到达目的地只需选中一条路，工程在汇合处却必须等所有工作都做完。
