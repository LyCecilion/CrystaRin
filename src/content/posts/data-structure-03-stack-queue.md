---
title: 从零开始的数据结构 Chapter 3 · 栈和队列
published: 2026-09-22
updated: 2026-12-11
description: 同样是收参赛表，摞起来和排队交，先拿到的是哪一张？从出入顺序认识栈和队列，再用栈匹配括号、计算表达式，看看递归调用时保存了什么。
tags:
  - 数据结构
  - 栈
  - 队列
  - 递归
category: 数据结构
---

<!-- markdownlint-disable MD024 -->

> [!NOTE]
>
> 该文章的初稿由 GPT-6.2 Sol 和 SWE 2.1 基于西安电子科技大学人工智能专业在《数据结构》课程使用的原始讲义做改写，修正了讲义中的错误、统一与规范了讲义中的记号和代码。GPT-6.3 Astra 基于此做了适合阅读的改写。零音完成了该文章的审核并修改了部分措辞。

运动会报名时，老师依次收到了 `4` 号、`7` 号和 `9` 号同学的参赛表。每收一张，就把它叠在上一张上面。现在伸手从最上面拿一张，拿到的是 `9` 号的表。

三位同学交完表，又按同样的顺序排队领号码牌。老师拿起第一块号码牌，该发给谁呢？这回轮到最早来的 `4` 号。

上一章的线性表允许我们指定位置，想取中间的 `7` 也可以。可在这两件事里，我们恰好希望把这种自由限制住。只要规定好从哪一端放入、从哪一端取出，取表的人不必记住谁最后交表，发牌的人也不必逐个核对到达时间。

## 栈的基本概念

我们把这叠表平放在桌上。只许往上添，也只许从上面拿。这样，想拿到 `4` 号的表，就得先拿走压在它上面的 `9` 号和 `7` 号的表。

只允许在同一端插入和删除的线性表叫作**栈**。允许操作的一端是**栈顶**，另一端是**栈底**。放入一项叫**进栈**（`push`），也叫压栈；取走一项叫**出栈**（`pop`），也叫弹栈。只想看一眼最上面是谁的表，还可以**取栈顶**（`peek`），看过以后不拿走。

下面我们把这一叠表从左往右写，左边是栈底，右边是栈顶。每行记录操作结束后的情形。

| 操作 | 栈内元素（栈底在左） | 说明 |
| --- | --- | --- |
| 初始 | 空 | |
| `push(4)` | `4` | `4` 是栈底 |
| `push(7)` | `4, 7` | `7` 成为栈顶 |
| `push(9)` | `4, 7, 9` | `9` 成为栈顶 |
| `pop` 得 `9` | `4, 7` | 最后进栈的最先出栈 |
| `pop` 得 `7` | `4` | |

只要 `7` 和 `9` 还同时在栈里，后进来的 `9` 就一定比 `7` 先出去。这条规则叫作**后进先出**（Last In, First Out，LIFO）。它并不要求我们等所有表都收齐了才开始取表。

有时我们要保存的是「事情做到哪一步了」。例如 `main` 调用 `parse`，`parse` 又调用 `read`。`read` 正常返回时，要先回到 `parse` 接着做，再由 `parse` 返回 `main`。这些尚未完成的调用按栈的次序恢复，称为**调用栈**。这说的是恢复的次序，实际机器也可以把一些参数放在寄存器里。

处理中断时若又被另一个中断打断，通常也要先恢复内层中断打断的现场，再恢复外层中断打断的现场。具体保存哪些寄存器、由硬件还是软件保存，则取决于平台。后面计算表达式、转换进制时，我们还会自己用栈保存暂时用不上的运算符和余数。

要让程序也能做表中的动作，除了进栈、出栈和取栈顶，还得能初始化一个空栈、判断栈是否为空、查询有多少项。我们先用数组，再用链表实现这些操作。

## 顺序栈

把第一张表的编号写在数组下标 `0` 处，第二张写在下标 `1` 处，依次从栈底存到栈顶。这样用一段连续的存储空间表示的栈叫作**顺序栈**。

### 顺序栈的基本操作

#### 算法思想

假设数组开头已经写着 `4, 7, 9`。取走 `9` 以后，要把下标 `2` 里的数改成什么，才能表示这里空了？写 `0` 不一定合适，因为下次要存的数也可能恰好是 `0`。

我们只要记住有效元素到哪里为止就够了。这个用来指出栈顶位置的量叫作**栈顶指针**。这里用整数 `top` 记录栈顶元素的下标，并不是 C 语言里的地址。取走 `9` 时，先读下标 `2`，再把 `top` 从 `2` 改成 `1`。即使 `9` 还写在数组里，栈里也只剩 `4, 7` 了。

接着把 `6` 压进去。如果直接写到 `data[top]`，就会把 `7` 覆盖掉。所以进栈要先让 `top` 加一，再写入 `6`。出栈正相反，若先减一再读，拿到的会是 `7`，漏掉了本该取走的 `6`。

从下标 `0` 数到 `top`，一共有 `top + 1` 项。最后一项出栈时，`top` 从 `0` 退到 `-1`，照这个式子算，长度恰好是 `0`。这样就不用另存一份长度了。`-1` 只表示空栈，不能拿它访问数组。

另一头也有一道边界。数组有 $C$ 格时，最后一格的下标是 $C-1$。满栈还要进栈叫作**上溢**，空栈还要出栈叫作**下溢**。所以我们在动 `top` 之前就要检查相应的边界。

> [!NOTE] 接口约定
>
> `top` 的取值范围是 `[-1, SEQ_CAPACITY - 1]`，有效区间是 `data[0..top]`，空栈时 `top` 为 `-1`。这些是不变量，任何操作结束后都成立。
>
> | 接口 | 参数与结果 |
> | --- | --- |
> | `seq_init` | 令 `top = -1`，既可初始化，也可将已有顺序栈置空；数组里残留的值不再是有效元素。 |
> | `seq_empty`、`seq_length` | 查询状态；`seq_length` 返回元素个数，即 `top + 1`。 |
> | `seq_push` | 栈满（上溢）时返回 `false`，栈不变。 |
> | `seq_pop`、`seq_peek` | 空栈（下溢）时返回 `false`，不写出参，栈不变；成功时把栈顶元素写入输出参数，`seq_peek` 不修改栈。 |
>
> 输出参数不得与栈的存储重叠；凡返回 `false`，都不改变栈或输出值。

#### 代码实现

```c
#include <stdbool.h>

#define SEQ_CAPACITY 1024

typedef struct
{
    int data[SEQ_CAPACITY];
    int top;
} SeqStack;

void seq_init(SeqStack *stack)
{
    stack->top = -1;
}

bool seq_empty(const SeqStack *stack)
{
    return stack->top < 0;
}

int seq_length(const SeqStack *stack)
{
    return stack->top + 1;
}

bool seq_push(SeqStack *stack, int value)
{
    if (stack->top >= SEQ_CAPACITY - 1)
        return false;
    ++stack->top;
    stack->data[stack->top] = value;
    return true;
}

bool seq_pop(SeqStack *stack, int *out)
{
    if (stack->top < 0)
        return false;
    *out = stack->data[stack->top];
    --stack->top;
    return true;
}

bool seq_peek(const SeqStack *stack, int *out)
{
    if (stack->top < 0)
        return false;
    *out = stack->data[stack->top];
    return true;
}
```

可以试着在 `4, 7, 9` 上先做一次 `seq_peek`，再做一次 `seq_pop`。两次都读到 `9`，只有第二次才让 `7` 重新成为栈顶。满栈时，`seq_push` 在改动 `top` 之前就返回了，原来的栈顶仍能照常取出。

#### 复杂度分析

上一章在顺序表中间插入一项，要把后面的元素逐个挪开。在栈顶插入，后面一项也没有。又因为 `top` 直接给出了位置，连查找也省去了。初始化、判空、求长度、进栈、出栈和取栈顶的时间都是 $\Theta(1)$。不过，数组在编译时就定好了容量，即使栈是空的，这块空间也要留着。

### 出栈序列的合法性判断

#### 算法思想

**题目**　`1、2、3` 必须按这个顺序进入同一个栈，但可以边进边出。`2、1、3` 和 `3、1、2` 哪个能作为出栈顺序？一般地，给定互不相同的元素的进栈次序，怎样判断一个指定的出栈次序是否可行？

**思路**　把 `1、2、3` 想成桌上排好的一列牌。每次进栈只能拿剩下的第一张。想让 `2` 最先出去，就得把 `1` 和 `2` 都压进去。现在能不能顺手把 `3` 也放上去？那样 `2` 就被挡住了，只能等 `3` 先出去，第一张便不可能是 `2` 了。

| 想要的出栈顺序 | 操作过程 | 能否做到 |
| --- | --- | --- |
| `2、1、3` | 压入 `1`、`2`，趁 `3` 还没进栈，先弹出 `2`，再弹出露出来的 `1`；最后压入并弹出 `3` | 能 |
| `3、1、2` | 必须先压入 `1`、`2`、`3`，才能弹出 `3`。此时 `2` 还压在 `1` 上面，第二个只能弹出 `2` | 不能 |

一般地，我们盯住下一个要弹出的值。栈顶还不是它，就不能出栈，只能按顺序再压一项。若输入已经用尽，栈顶仍不对，就没有可走的下一步了。

一旦栈顶正是要找的值，也就必须立刻弹出它。因为每个值只出现一次，再压入任何一项都会挡住它，后面也没有第二张同样的牌可用。可见，每一步都没有别的可行选择。照此模拟失败，就能断定这个次序不可能，不必退回去试别的压栈时机。

> [!NOTE] 接口约定
>
> `in` 与 `out` 各有 `count` 个互异元素，`0 <= count <= SEQ_CAPACITY`；函数不修改两个数组。

#### 代码实现

```c
bool stack_permutation(const int *in, const int *out, int count)
{
    SeqStack stack;
    seq_init(&stack);
    int next = 0;
    for (int i = 0; i < count; ++i)
    {
        int top_value = 0;
        while (next < count && !(seq_peek(&stack, &top_value) && top_value == out[i]))
            seq_push(&stack, in[next++]);
        if (!seq_peek(&stack, &top_value) || top_value != out[i] || !seq_pop(&stack, &top_value))
            return false;
    }
    return next == count;
}
```

#### 复杂度分析

外层每轮要弹出一项，有一轮可能要先压入全部 $n$ 项。但这一轮压完，后面的轮次就再也没有牌可压了。把各轮合在一起，每张牌至多进栈、出栈各一次，总时间为 $O(n)$。最多同时暂存 $n$ 项，本实现复用定长 `SeqStack`。

### 最小值栈

#### 算法思想

栈里依次放了 `4, 2, 7`，我们用一个变量记住最小值 `2`。弹出 `7` 时，这个变量不用改。再弹出 `2` 呢？只看这个变量，已经没法知道以前的最小值是 `4` 了。若每次都回头扫描，就不能保证在 $O(1)$ 时间内得到最小值。

我们希望弹出 `2` 时能恢复它进来之前的答案。以后若有更小的值进来，也要先恢复最近一次的答案。这恰好又是一个栈。我们把所有值照常压入 `values`，另用 `mins` 保存历次成为最小值的元素。

再添一个和最小值相等的 `2` 试试。下表中，两个栈都是右端为栈顶。

| 操作后 | `values` | `mins` | 当前最小值 |
| --- | --- | --- | --- |
| 压入 `4` | `4` | `4` | `4` |
| 压入 `2` | `4, 2` | `4, 2` | `2` |
| 压入 `7` | `4, 2, 7` | `4, 2` | `2` |
| 再压入 `2` | `4, 2, 7, 2` | `4, 2, 2` | `2` |
| 弹出 `2` | `4, 2, 7` | `4, 2` | `2` |
| 弹出 `7` | `4, 2` | `4, 2` | `2` |
| 弹出 `2` | `4` | `4` | `4` |

如果只记严格变小的值，第一次弹出 `2` 时，`mins` 里唯一的 `2` 就会被删掉，答案会提前变成 `4`。所以新值**小于或等于**当前最小值时都要记一份。出栈时，弹出的值若等于 `mins` 的栈顶，就从 `mins` 也弹出一份。比最小值大的元素进来时没留下记录，出去时也不必改 `mins`。

> [!NOTE] 接口约定
>
> 元素总数不超过 `SEQ_CAPACITY`，因此最小值栈的入栈不会失败（它的元素数不会超过值栈）。空栈时出栈、取栈顶、取最小值都返回 `false`，且不写输出参数。

#### 代码实现

```c
typedef struct
{
    SeqStack values;
    SeqStack mins;
} MinStack;

void minstack_init(MinStack *stack)
{
    seq_init(&stack->values);
    seq_init(&stack->mins);
}

bool minstack_empty(const MinStack *stack)
{
    return seq_empty(&stack->values);
}

bool minstack_push(MinStack *stack, int value)
{
    int current_min = 0;
    if (!seq_push(&stack->values, value))
        return false;
    if (!seq_peek(&stack->mins, &current_min) || value <= current_min)
        return seq_push(&stack->mins, value);
    return true;
}

bool minstack_pop(MinStack *stack, int *out)
{
    int current_min = 0;
    if (!seq_pop(&stack->values, out))
        return false;
    if (seq_peek(&stack->mins, &current_min) && current_min == *out)
        seq_pop(&stack->mins, &current_min);
    return true;
}

bool minstack_top(const MinStack *stack, int *out)
{
    return seq_peek(&stack->values, out);
}

bool minstack_min(const MinStack *stack, int *out)
{
    return seq_peek(&stack->mins, out);
}
```

#### 复杂度分析

进栈、出栈、取栈顶和取最小值都只访问两个栈的栈顶，时间 $O(1)$。最小值栈最多同时存 $n$ 项（例如连续压入相等的值），本实现为它预留 `SEQ_CAPACITY` 个槽。

## 共享栈

### 算法思想

假如我们只有六格空间，要放两个栈。各分三格，左栈放了三项，右栈只放了一项。左栈现在想再压一项，却只能报告上溢。明明还空着两格，能不能借给左栈用呢？

若两个栈都从左往右长，就要挪动右栈才能给左栈腾地方。我们把右栈掉个头，栈底固定在数组最右端，让它往左长。这样两个栈顶相向而行，中间的空格谁都能用。这就是**共享栈**。

以容量为 `6` 的共享数组为例，左栈压入 `4`、`7`，右栈压入 `9` 之后，布局如下：

![共享栈：左栈底在下标 0 向右生长，右栈底在下标 5 向左生长，中间的空槽属于任何一个栈](./data-structure-03-stack-queue/shared-stack.png)

沿图的两边往中间看。左栈顶 `7` 在下标 `1`，下一项会写在 `2`。右栈顶 `9` 在下标 `5`，下一项会写在 `4`。如果这次左栈一口气压入三项，它可以依次占用 `2, 3, 4`，右栈的 `9` 一直不用挪。

**判空要看是哪一侧，判满则看整个数组。** 两个栈的操作方向正好相反：

| 状态 | 左栈 | 右栈 |
| --- | --- | --- |
| 初始化（空） | `left_top = -1` | `right_top = SHARED_CAPACITY` |
| 空栈条件 | `left_top < 0` | `right_top >= SHARED_CAPACITY` |
| 进栈动作 | `++left_top` 后写入 | `--right_top` 后写入 |
| 出栈动作 | 读出后 `--left_top` | 读出后 `++right_top` |

**判满不分左右。** 例如 `left_top = 2`、`right_top = 3` 时，两个栈顶已经相邻：左栈再压一项会覆盖右栈的下标 `3`，右栈再压一项会覆盖左栈的下标 `2`。所以两侧进栈前都先检查 `left_top + 1 == right_top`；若已满就直接返回，不移动任何一侧的栈顶。

**右栈为空时，栈顶下标在数组外。** 容量为 `6` 时，有效下标是 `0` 到 `5`，`right_top = 6` 表示右栈没有栈顶，不是要访问 `data[6]`。正常操作不会让 `right_top` 大于容量，所以判空写 `>= SHARED_CAPACITY` 与写 `== SHARED_CAPACITY` 效果相同。

> [!NOTE] 接口约定
>
> 任一时刻，左栈占 `data[0..left_top]`，右栈占 `data[right_top..SHARED_CAPACITY - 1]`，恒有 `left_top < right_top`。
>
> | 接口 | 参数与结果 |
> | --- | --- |
> | `shared_init` | 初始化调用者提供的共享栈，两栈均为空。 |
> | `shared_empty_left` 等四个查询 | 分侧判空、分侧求长度；长度之和不超过 `SHARED_CAPACITY`。 |
> | `shared_push_left` 等两个进栈 | 全满（`left_top + 1 == right_top`）时返回 `false`，两个栈都不变。 |
> | `shared_pop_left` 等两个出栈、两个取顶 | 该侧为空时返回 `false`，不写出参；成功时只影响该侧，另一侧的内容与栈顶位置不变。 |
>
> 凡返回 `false`，两个栈与输出值都不变。特别地，向已满的共享栈进栈失败时，**另一侧** 也必须保持可用：失败之后另一侧的出栈、取顶应返回与之前相同的元素。

### 代码实现

```c
#define SHARED_CAPACITY 1024

typedef struct
{
    int data[SHARED_CAPACITY];
    int left_top;
    int right_top;
} SharedStack;

void shared_init(SharedStack *stack)
{
    stack->left_top = -1;
    stack->right_top = SHARED_CAPACITY;
}

bool shared_empty_left(const SharedStack *stack)
{
    return stack->left_top < 0;
}

bool shared_empty_right(const SharedStack *stack)
{
    return stack->right_top >= SHARED_CAPACITY;
}

int shared_length_left(const SharedStack *stack)
{
    return stack->left_top + 1;
}

int shared_length_right(const SharedStack *stack)
{
    return SHARED_CAPACITY - stack->right_top;
}

static bool shared_full(const SharedStack *stack)
{
    return stack->left_top + 1 == stack->right_top;
}

bool shared_push_left(SharedStack *stack, int value)
{
    if (shared_full(stack))
        return false;
    ++stack->left_top;
    stack->data[stack->left_top] = value;
    return true;
}

bool shared_push_right(SharedStack *stack, int value)
{
    if (shared_full(stack))
        return false;
    --stack->right_top;
    stack->data[stack->right_top] = value;
    return true;
}

bool shared_pop_left(SharedStack *stack, int *out)
{
    if (stack->left_top < 0)
        return false;
    *out = stack->data[stack->left_top];
    --stack->left_top;
    return true;
}

bool shared_pop_right(SharedStack *stack, int *out)
{
    if (stack->right_top >= SHARED_CAPACITY)
        return false;
    *out = stack->data[stack->right_top];
    ++stack->right_top;
    return true;
}

bool shared_peek_left(const SharedStack *stack, int *out)
{
    if (stack->left_top < 0)
        return false;
    *out = stack->data[stack->left_top];
    return true;
}

bool shared_peek_right(const SharedStack *stack, int *out)
{
    if (stack->right_top >= SHARED_CAPACITY)
        return false;
    *out = stack->data[stack->right_top];
    return true;
}
```

还有一种看似矛盾的情形：右栈一项也没有，左栈却占满了六格。这时 `left_top = 5`，`right_top = 6`。代入 `shared_full`，两者仍然相邻，右栈虽然是空的，却不能进栈。可见，两个进栈操作可以共用一个判满函数，出栈和取栈顶却要各自判空。

### 复杂度分析

与两个独立的顺序栈一样，共享栈的所有操作都是 $\Theta(1)$。共享改变的不是时间，而是 **空间利用**：容量为 $C$ 的数组可以容纳总数不超过 $C$ 的任意分布，而两个容量各为 $C/2$ 的独立栈只允许每侧不超过 $C/2$。代价是两侧共用满栈条件，任何一侧的大量进栈都可能让另一侧提前失败——共享栈适合两侧总量有界、但各占多少不可预知的场景。

## 链栈

共享栈能调剂两边的空位，可如果连两个栈合起来需要多大都估不准呢？我们可以等到每次进栈时才申请一个结点，出栈时再还回去。用链表表示的栈叫作**链栈**。它不受固定槽数的限制，不过申请内存仍可能失败。

### 链栈的基本操作

#### 算法思想

如果照数组的样子，把 `4, 7, 9` 存成 `4 → 7 → 9 → NULL`，栈顶就在表尾。即使另外记住了 `9` 的地址，出栈时也只能从 `9` 找到 `NULL`，找不到应该接任栈顶的 `7`。要改 `7` 的链接，就得从 `4` 开始找。

换一个方向，让每个新结点都指向原来的栈顶。下表把链首写在左边，因此这一次**左边是栈顶**。

| 操作 | 链（左为栈顶） |
| --- | --- |
| `push(4)` | `4 → NULL` |
| `push(7)` | `7 → 4 → NULL` |
| `push(9)` | `9 → 7 → 4 → NULL` |

出栈时摘下链首 `9`，新的栈顶是它的后继 `7`——正好是 `9` 进栈之前的旧栈顶。这解释了为什么链栈不需要栈底指针：恢复「上一个栈顶」所需的信息已经存在被删结点的 `next` 里，先读后删即可。

现在要把指向 `9` 的那根指针改为指向 `7`。这根指针放在哪里呢？沿用上一章的两种做法，可以放在一个固定的头结点里，也可以直接放在调用者的指针变量里。

| | 带头结点 | 不带头结点 |
| --- | --- | --- |
| 空栈的表示 | 哨兵结点的 `next` 为 `NULL` | 头指针本身为 `NULL` |
| 进栈、出栈是否改头指针 | 不改，只改哨兵的 `next` | 改，栈对象本身可能被替换 |
| 调用方式 | 传哨兵地址即可 | 需要传头指针的指针 |
| 额外代价 | 一个没有载荷的结点 | 无 |

#### 代码实现

> [!NOTE] 接口约定／带头结点
>
> 调用者提供一个 `LinkNode` 作为 **哨兵结点**，其生命期须覆盖栈的全部使用过程。数据结点由栈负责释放；本章以 `int` 表示长度，约定元素数不超过 `INT_MAX`。
>
> | 接口 | 参数与结果 |
> | --- | --- |
> | `link_init` | 初始化调用者提供的哨兵结点，栈为空。 |
> | `link_empty`、`link_length` | 查询状态；`link_length` 只数数据结点，遍历链表。 |
> | `link_push` | 内存分配失败时返回 `false`，栈不变。 |
> | `link_pop`、`link_peek` | 空栈（下溢）时返回 `false`，不写出参；`seq` 一族的契约同样适用：失败时栈与输出值都不变。 |
> | `link_clear` | 释放哨兵之后的全部数据结点，栈回到空态；哨兵结点本身由调用者处置。 |
>
> 哨兵结点没有载荷，其 `value` 字段不参与任何操作。

```c
#include <stdlib.h>

typedef struct LinkNode
{
    int value;
    struct LinkNode *next;
} LinkNode;

void link_init(LinkNode *sentinel)
{
    sentinel->next = NULL;
}

bool link_empty(const LinkNode *sentinel)
{
    return sentinel->next == NULL;
}

int link_length(const LinkNode *sentinel)
{
    int length = 0;
    for (const LinkNode *node = sentinel->next; node != NULL; node = node->next) ++length;
    return length;
}

bool link_push(LinkNode *sentinel, int value)
{
    LinkNode *node = malloc(sizeof(*node));
    if (node == NULL)
        return false;
    node->value = value;
    node->next = sentinel->next;
    sentinel->next = node;
    return true;
}

bool link_pop(LinkNode *sentinel, int *out)
{
    LinkNode *top = sentinel->next;
    if (top == NULL)
        return false;
    *out = top->value;
    sentinel->next = top->next;
    free(top);
    return true;
}

bool link_peek(const LinkNode *sentinel, int *out)
{
    if (sentinel->next == NULL)
        return false;
    *out = sentinel->next->value;
    return true;
}

void link_clear(LinkNode *sentinel)
{
    LinkNode *node = sentinel->next;
    while (node != NULL)
    {
        LinkNode *next = node->next;
        free(node);
        node = next;
    }
    sentinel->next = NULL;
}
```

`link_push` 先分配结点、后改链，因此分配失败时栈保持原样——这正是契约中「失败时栈不变」的实现。`link_pop` 的三步有固定次序：先读出载荷与后继，再改链，最后释放结点。若先 `free(top)` 再读 `top->next`，读的就是已释放内存。`link_clear` 在释放每个结点前保存后继，理由相同。

> [!NOTE] 接口约定／不带头结点
>
> 不带头结点时，栈对象就是一个指向栈顶结点的指针，空栈用 `NULL` 表示。由于进栈、出栈会替换这个指针本身，调用者必须传入指针的地址；查询接口接收头指针的值即可。
>
> | 接口 | 参数与结果 |
> | --- | --- |
> | `bare_init` | 把头指针置为 `NULL`。 |
> | `bare_empty`、`bare_length` | 与带头结点版本语义相同。 |
> | `bare_push`、`bare_pop`、`bare_peek` | 成败契约与带头结点版本相同，但前两个要传头指针的地址。 |
> | `bare_clear` | 释放全部结点并把头指针置为 `NULL`。 |

```c
void bare_init(LinkNode **top)
{
    *top = NULL;
}

bool bare_empty(const LinkNode *top)
{
    return top == NULL;
}

int bare_length(const LinkNode *top)
{
    int length = 0;
    for (const LinkNode *node = top; node != NULL; node = node->next) ++length;
    return length;
}

bool bare_push(LinkNode **top, int value)
{
    LinkNode *node = malloc(sizeof(*node));
    if (node == NULL)
        return false;
    node->value = value;
    node->next = *top;
    *top = node;
    return true;
}

bool bare_pop(LinkNode **top, int *out)
{
    LinkNode *first = *top;
    if (first == NULL)
        return false;
    *out = first->value;
    *top = first->next;
    free(first);
    return true;
}

bool bare_peek(const LinkNode *top, int *out)
{
    if (top == NULL)
        return false;
    *out = top->value;
    return true;
}

void bare_clear(LinkNode **top)
{
    LinkNode *node = *top;
    while (node != NULL)
    {
        LinkNode *next = node->next;
        free(node);
        node = next;
    }
    *top = NULL;
}
```

设调用者有个指针变量 `head` 指向 `9`。把 `head` 的值传给函数，函数可以顺着它读到 `9`，但把形参改成指向 `7`，改的只是函数里的副本。要让出栈后调用者的 `head` 也指向 `7`，就要把 `&head` 交给 `bare_pop`，让它通过 `*top` 改写原变量。

带头结点时，同样的改动发生在 `sentinel->next` 上。哨兵的地址始终不变，传入这个地址就能改到那个字段。两种写法保存栈顶的位置不同，取得的值和出栈次序却完全一样。

#### 复杂度分析

链栈的进栈、出栈、取栈顶、判空都只访问常数个结点；按一次分配或释放计为常数时间的模型，这些操作耗时 $O(1)$。求长度则要遍历全部 $n$ 个结点，耗时 $\Theta(n)$；清空也要逐个释放结点，耗时 $\Theta(n)$。若频繁查询长度，可以在栈对象中维护一个计数器。链栈不必预留空槽，代价是每个结点要多存一个链接，每次进栈还可能因分配失败而无法完成。

## 队列

回到排队领号码牌的三位同学。`4` 号领完离开，接下来该轮到 `7` 号。即使这时又来了 `6` 号，`6` 号也只能排到 `9` 号后面，不能抢在 `7` 号前面。

只允许在一端插入、另一端删除的线性表叫作**队列**。新来的人排在**队尾**，叫作**入队**；从**队头**取走一项，叫作**出队**。没有元素时叫作**空队列**。每个新来的元素都在原有元素之后，所以最早入队的最先出队，这就是**先进先出**（First In, First Out，FIFO）。

按提交次序打印文档、按按键次序读取键盘缓冲区里的字符，用的都是这条规则。我们仍然可以用数组或链表来存放队列。先试试数组。

### 顺序队列的假溢出

用数组存放队列，就得决定取走第一项后怎么办。如果坚持让队头总在下标 `0`，每走一个人，后面的人都得往前挪一格。其实，我们只要记下下一位站在哪里，就不用让别人挪动了。

我们用 `front` 记下一次出队要读的位置，用 `rear` 记下一次入队要写的位置。特别留意，`rear` 指的是队尾元素**后面一格**。从空队开始，两个下标都是 `0`。入队先写再把 `rear` 加一，出队先读再把 `front` 加一。下面换成五格数组，依次放入 `1` 到 `5`。

| 操作 | 数组内容（`·` 表示已退出有效区间） | `front` 一侧 | `rear` 一侧 |
| --- | --- | --- | --- |
| 入队 `1, 2, 3, 4, 5` | `[1, 2, 3, 4, 5]` | 指向下标 `0` | 已到下标 `4` 之后 |
| 出队两次（取走 `1, 2`） | `[·, ·, 3, 4, 5]` | 指向下标 `2` | 不变 |
| 再入队 `6` | 无处可写 | — | 已经越界 |

下标 `0` 和 `1` 都已经空出来了，可 `rear` 还是 `5`，直接写 `data[5]` 就越界了。像这样，数组里还有空位，只因写入位置走到了尽头而无法入队，叫作**假上溢**。

我们可以把 `3, 4, 5` 搬回开头，让 `rear` 回到 `3`。不过，队列里有 $n$ 项就可能要搬 $n$ 项，耗时 $O(n)$。也可以改用链表，每来一项就新接一个结点，稍后我们会这样做。

先试一种不用搬动任何元素的办法。既然下标 `0` 已经空出来了，能不能直接把 `6` 写到那里，让它排在 `5` 后面？

### 循环队列

只要我们约定，沿着数组读到下标 `4` 以后，下一格是 `0`，就能按 `2, 3, 4, 0` 的下标次序读出 `3, 4, 5, 6`。内存里的数组仍然是一排，首尾相接的是我们访问它的次序。这样存放的队列叫作**循环队列**。

怎样让下标只在走到末尾时才回头？把下标加一，再取它除以容量的余数。五格数组中，`3` 加一得 `4`，除以 `5` 余 `4`；`4` 加一得 `5`，除以 `5` 正好余 `0`。把这个办法写成一般的形式就是

$$
\text{next}(i) = (i + 1) \bmod \text{CAPACITY}
$$

入队让 `rear` 这样走，出队让 `front` 这样走。回到刚才的例子，我们得从头推演一次，因为这回写完 `5`，`rear` 就已经绕回 `0` 了。

#### 两个下标相等，队列里有几项

先假定五格都能用。下表暂时由我们在纸上记下队列的内容，程序里仍然只有两个下标用来表示范围。

| 操作后 | 从队头到队尾 | `front` | `rear` |
| --- | --- | --- | --- |
| 初始化 | 空 | `0` | `0` |
| 放入 `1, 2, 3, 4` | `1, 2, 3, 4` | `0` | `4` |
| 放入 `5` | `1, 2, 3, 4, 5` | `0` | `0` |
| 取走 `1, 2` | `3, 4, 5` | `2` | `0` |
| 放入 `6` | `3, 4, 5, 6` | `2` | `1` |
| 放入 `7` | `3, 4, 5, 6, 7` | `2` | `2` |
| 依次取走这五项 | 空 | `2` | `2` |

看看最后两行。下标都是 `(2, 2)`，一行里有五项，另一行却一项也没有。去看数组里有没有数字也没用，出队时我们根本没擦掉那些数字。

差别在于，从 `front` 沿环走到 `rear`，空队走了零步，满队走了整整一圈。取余数恰好把这一圈的差别抹掉了。我们可以不让队列走满一圈，也可以另记一点信息，把这两种情形分开。

| 方案 | 补充的信息 | 可用容量 | 判空 | 判满 |
| --- | --- | --- | --- | --- |
| 留一格／牺牲单元 | 无，靠空出一个单元错开 | `CAPACITY - 1` | `rear == front` | `(rear + 1) % CAPACITY == front` |
| `tag` 标志 | 最近一次成功的入队或出队 | `CAPACITY` | 下标相等且 `tag` 标记为出队 | 下标相等且 `tag` 标记为入队 |
| 长度法 | 元素个数 `length` | `CAPACITY` | `length == 0` | `length == CAPACITY` |

#### 预留空位法：让两个下标只在队空时相遇

##### 算法思想

先回到放入 `6` 的那一行。`front = 2`，`rear = 1`。虽然下标 `1` 还空着，但只要再放入 `7`，`rear` 就会从 `1` 走到 `2`。如果我们决定把两个下标相等的情形专门留给空队，就必须在写入 `7` **之前**停下来。

所以，判断能否再放一项时，我们先在纸上让 `rear` 试走一步。若 `(rear + 1) % CAPACITY == front`，就算队满，不写也不走。这样始终至少留出一个空位，五格最多存四项。这种办法也叫**牺牲一个单元**。

再看一个同样有五格的环。这一次我们从图中读出队列，再试着入队和出队。

![5 格循环队列：front 为 3 指向队头 7，rear 为 1 是下一写入位置](./data-structure-03-stack-queue/ring-queue.png)

先找到 `front = 3`，从这里开始读。下标 `3` 存着 `7`，下一格是下标 `4` 的 `9`，再下一格绕回到下标 `0` 的 `4`。走到 `rear = 1` 就停，**不读这一格**。所以队列是 `7, 9, 4`，按数组下标从小到大读出的 `4, 7, 9` 并不是出队顺序。

我们刚才走了几步？从 `3` 走到数组末尾再绕回 `0`，走了 `5 - 3` 步。再从 `0` 走到 `1`，又走了 `1` 步。合起来是 `5 - 3 + 1 = 3` 步，正好每一步跨过一个有效元素。

如果没有绕回，直接算 `rear - front` 就够了。为了两种情况用同一个式子，我们先加一圈的长度，避免在 C 中对负数取余，再对容量取余。没有绕回时，多加的一圈会被去掉；绕回时，加上这一圈才得到正确的距离。

$$
(\text{rear} - \text{front} + \text{CAPACITY}) \bmod \text{CAPACITY} = (1 - 3 + 5) \bmod 5 = 3
$$

两个下标相等时，公式给出 `0`。刚才我们特意排除了走满一圈的可能，所以这个答案不会有歧义。

接着在图上试几步。每行都是操作后的状态，最后一列是假如现在还想入队，`rear` 试走一步会到哪里。

| 操作 | 从队头到队尾 | `front` | `rear` | 试走的结果 |
| --- | --- | --- | --- | --- |
| 图中状态 | `7, 9, 4` | `3` | `1` | 到 `2`，可入队 |
| 把 `6` 写入下标 `1` | `7, 9, 4, 6` | `3` | `2` | 到 `3`，已满 |
| 取走 `7` | `9, 4, 6` | `4` | `2` | 到 `3`，可入队 |
| 把 `8` 写入下标 `2` | `9, 4, 6, 8` | `4` | `3` | 到 `4`，已满 |

第一次满时，空着的是下标 `2`。第二次满时，`2` 已经用上了，空着的是刚才放 `7` 的下标 `3`。我们牺牲的是一格的容量，并没有永久停用某一格。

> [!NOTE] 接口约定
>
> 队列存储由调用者提供，`ring_init` 只初始化下标，不清零数组。不变量：空出一个单元，`front` 指向队头元素，`rear` 指向下一写入位置。各接口行为如下。
>
> | 接口 | 参数与结果 |
> | --- | --- |
> | `ring_init`、`ring_clear` | 初始化或置空调用者提供的队列；清空只复位下标，不擦除旧值。 |
> | `ring_empty`、`ring_length` | 查询对应的性质。 |
> | `ring_enqueue` | 队列满时失败，队列不变；否则写入 `rear` 处并推进 `rear`。 |
> | `ring_dequeue`、`ring_front` | 队空时失败，不写输出参数；成功时输出参数取走队头值，出队额外推进 `front`。`out` 须指向有效的 `int`。 |
>
> 凡返回 `false`，队列与输出参数均不变。

##### 代码实现

```c
#include <stdbool.h>

#define RING_CAPACITY 6

typedef struct
{
    int data[RING_CAPACITY];
    int front;
    int rear;
} RingQueue;

void ring_init(RingQueue *queue)
{
    queue->front = 0;
    queue->rear = 0;
}

void ring_clear(RingQueue *queue)
{
    queue->front = queue->rear;
}

bool ring_empty(const RingQueue *queue)
{
    return queue->rear == queue->front;
}

int ring_length(const RingQueue *queue)
{
    return (queue->rear - queue->front + RING_CAPACITY) % RING_CAPACITY;
}

bool ring_enqueue(RingQueue *queue, int value)
{
    if ((queue->rear + 1) % RING_CAPACITY == queue->front)
        return false;
    queue->data[queue->rear] = value;
    queue->rear = (queue->rear + 1) % RING_CAPACITY;
    return true;
}

bool ring_dequeue(RingQueue *queue, int *out)
{
    if (ring_empty(queue))
        return false;
    *out = queue->data[queue->front];
    queue->front = (queue->front + 1) % RING_CAPACITY;
    return true;
}

bool ring_front(const RingQueue *queue, int *out)
{
    if (ring_empty(queue))
        return false;
    *out = queue->data[queue->front];
    return true;
}
```

图里用五格便于数位置，代码的 `RING_CAPACITY` 是 `6`，可以存五项。注意 `ring_enqueue` 试走一步只是为了判满，真正写入的仍是当前的 `rear`。如果先把 `rear` 改成下一格再写，图中的 `6` 就会写到下标 `2`，而我们读到下标 `1` 时却会把一个空位当成队尾元素。

清空时也不需要把两个下标都改回 `0`。例如上表最后一行，只需让 `front` 从 `4` 改成 `rear` 的值 `3`。此后再入队，第一项就从下标 `3` 开始存。

##### 复杂度分析

判空、求长度、入队、出队、取队头和复位都只做常数次下标操作，耗时 $O(1)$。环绕只是下标变化，不再需要移动元素。容量为 $C$ 的数组最多同时存 $C-1$ 项。

#### 标志法：是谁走到了谁的位置

##### 算法思想

如果五格都想用，我们就允许 `rear` 从 `1` 走到 `front` 所在的 `2`。此时刚刚放进了一项，不可能把队列放空，所以相遇意味着满。反过来，若刚刚取走一项，`front` 追上了 `rear`，就不可能是满，只能是空。

我们用一个标志 `tag` 记下这件事。每次成功入队就记 `1`，成功出队就记 `0`。刚初始化或清空时，虽然没有真的出队，也记 `0`，让它和刚取走最后一项时一样。

| 五格环中的操作后 | `front` | `rear` | `tag` | 判断 |
| --- | --- | --- | --- | --- |
| 放入 `6` | `2` | `1` | `1` | 下标不同，既不空也不满 |
| 再放入 `7` | `2` | `2` | `1` | 入队后相遇，满 |
| 取走 `3` | `3` | `2` | `0` | 下标不同，仍有四项 |
| 取走剩下四项 | `2` | `2` | `0` | 出队后相遇，空 |

> [!NOTE] 接口约定
>
> 存储、输出参数及失败时保持原状的约定与留一格法相同。`flag_init` 和 `flag_clear` 置空队列，`flag_empty` 和 `flag_full` 分别判空、判满。`flag_enqueue` 在满时失败，`flag_dequeue` 和 `flag_front` 在空时失败；查看队头不改变 `tag`。全部 `FLAG_CAPACITY` 格都可用。

##### 代码实现

```c
#define FLAG_CAPACITY 6

typedef struct
{
    int data[FLAG_CAPACITY];
    int front;
    int rear;
    int tag;
} FlagQueue;

void flag_init(FlagQueue *queue)
{
    queue->front = 0;
    queue->rear = 0;
    queue->tag = 0;
}

void flag_clear(FlagQueue *queue)
{
    queue->front = queue->rear;
    queue->tag = 0;
}

bool flag_empty(const FlagQueue *queue)
{
    return queue->rear == queue->front && queue->tag == 0;
}

bool flag_full(const FlagQueue *queue)
{
    return queue->rear == queue->front && queue->tag == 1;
}

bool flag_enqueue(FlagQueue *queue, int value)
{
    if (flag_full(queue))
        return false;
    queue->data[queue->rear] = value;
    queue->rear = (queue->rear + 1) % FLAG_CAPACITY;
    queue->tag = 1;
    return true;
}

bool flag_dequeue(FlagQueue *queue, int *out)
{
    if (flag_empty(queue))
        return false;
    *out = queue->data[queue->front];
    queue->front = (queue->front + 1) % FLAG_CAPACITY;
    queue->tag = 0;
    return true;
}

bool flag_front(const FlagQueue *queue, int *out)
{
    if (flag_empty(queue))
        return false;
    *out = queue->data[queue->front];
    return true;
}
```

表中前两行的 `tag` 都是 `1`，却只有第二行满了。所以 `flag_full` 要同时看下标和标志。若队满时再尝试一次入队，操作没有成功，标志也不应改变。

#### 长度法：从队头数出队尾

##### 算法思想

刚才我们只想区分零项和五项。如果还经常要问队列里有几项，不妨直接记下元素个数 `length`。入队就加一，出队就减一。这样，`length == 0` 表示空，`length == CAPACITY` 表示满。

看起来我们要记三个数了。可是图里 `front = 3`，若还知道有三项，沿环跨过下标 `3, 4, 0`，就能找到下一写入位置 `1`。也就是说，从 `front` 出发走 `length` 步就是 `rear`。所以我们可以用 `length` **替代** `rear`，需要写入时再算 `(front + length) % CAPACITY`。

满队时算出来的下标恰好是 `front`。这时那里还放着队头元素，必须先判满，不能直接写。

> [!NOTE] 接口约定
>
> 存储由调用者提供。不变量：`front` 指向队头元素，`length` 是元素个数，队尾后位置由 `front` 与 `length` 推出。`len_clear` 只复位计数与下标；`len_enqueue` 在满时、`len_dequeue` 与 `len_front` 在空时失败，队列与输出参数均不变。

##### 代码实现

```c
#define LEN_CAPACITY 6

typedef struct
{
    int data[LEN_CAPACITY];
    int front;
    int length;
} LenQueue;

void len_init(LenQueue *queue)
{
    queue->front = 0;
    queue->length = 0;
}

void len_clear(LenQueue *queue)
{
    queue->front = 0;
    queue->length = 0;
}

bool len_empty(const LenQueue *queue)
{
    return queue->length == 0;
}

bool len_full(const LenQueue *queue)
{
    return queue->length == LEN_CAPACITY;
}

int len_length(const LenQueue *queue)
{
    return queue->length;
}

bool len_enqueue(LenQueue *queue, int value)
{
    if (len_full(queue))
        return false;
    queue->data[(queue->front + queue->length) % LEN_CAPACITY] = value;
    queue->length++;
    return true;
}

bool len_dequeue(LenQueue *queue, int *out)
{
    if (len_empty(queue))
        return false;
    *out = queue->data[queue->front];
    queue->front = (queue->front + 1) % LEN_CAPACITY;
    queue->length--;
    return true;
}

bool len_front(const LenQueue *queue, int *out)
{
    if (len_empty(queue))
        return false;
    *out = queue->data[queue->front];
    return true;
}
```

入队的写入下标 `(front + length) % LEN_CAPACITY`，就是从队头跨过全部有效元素后抵达的第一格。出队时不必改队尾：`front` 前进一步、`length` 减一，两者之和在环上不变。例如容量为 `6`，`front = 5`、`length = 2` 时，两个元素在下标 `5` 和 `0`，下一写入位置为 `1`；取走下标 `5` 的元素后，`front = 0`、`length = 1`，下一写入位置仍为 `1`。

##### 复杂度分析

三种方案的入队、出队、查看队头都只需 $O(1)$ 时间。与留一格法相比，标志法多存一个标志，换回一个可用槽位；长度法则以 `length` 代替 `rear`，字段数没有增加，且能直接读出元素个数。

#### 五格数组能入队五次吗

**题目**　数组有五格，最初为空，中途不出队，连续尝试入队五次。三种循环队列分别能接受几次？怎样只看留一格法的两个下标或长度法的元素个数，判断下一次入队能否成功？

**思路**　前四项都能放进去。现在队头在下标 `0`，下一项要写下标 `4`。试着让下一写入位置再往前走一步，就回到了 `0`。

留一格法到此为止，第五次会失败。标志法可以继续写，写完两个下标都是 `0`，但 `tag = 1` 表示满。长度法也可以写满，`length` 从 `4` 变成 `5`，与空队的 `0` 不同。再试第六次，三种办法都会拒绝。

> [!NOTE] 接口约定
>
> 两个函数都只判断能否入队，不实际写入。容量须为正数；下标须在 `[0, capacity)` 内，长度须在 `[0, capacity]` 内。

```c
bool can_enqueue_ring(int front, int rear, int capacity)
{
    return (rear + 1) % capacity != front;
}

bool can_enqueue_length(int length, int capacity)
{
    return length < capacity;
}
```

两个判断都只做固定次数的运算，时间和辅助空间都是 $O(1)$。

### 双端队列

队中从左到右有 `1, 2, 3`。若左端是队头，普通队列可以直接取走 `1`。但如果刚排到队尾的 `3` 又决定离开呢？按普通队列的规则，我们得先取走 `1` 和 `2`，才能碰到 `3`。

把两端都开放，允许在任一端插入或删除，就得到了**双端队列**（deque，double-ended queue）。它既可以用循环数组实现，也可以用双向链表实现。稍后求滑动窗口最大值时，我们会从一端删除过期的元素，从另一端删除不再有用的元素。

如果只开放一部分操作，还能得到两种受限的双端队列。这里的输入指插入，输出指删除。

| 变体 | 一端允许 | 另一端允许 |
| --- | --- | --- |
| 输入受限的双端队列 | 插入和删除 | 只允许删除 |
| 输出受限的双端队列 | 插入和删除 | 只允许插入 |

变体的区别是「受限的是哪类操作」：输入受限只有一个入口，但两端都能出；输出受限恰好相反。以输入受限为例，让 `1, 2, 3` 依次从左端进，队中从左到右是 `3, 2, 1`。可以左取 `3`、右取 `1`、再取 `2`。若这是栈，第一步取走 `3` 后就只能取 `2`：正是多出的那个出口，让同样的输入有了新的出队次序。

#### 在循环数组的两端插入和删除

##### 算法思想

我们沿用长度法。假设八格数组里有 `7, 9`，存在下标 `0, 1`，这时 `front = 0`，`length = 2`。要把 `4` 插到 `7` 前面，不用把 `7` 和 `9` 往后搬，只要退到下标 `7` 写入 `4` 即可。

| 操作后 | 这次读写的下标 | `front` | `length` | 从队头到队尾 |
| --- | --- | --- | --- | --- |
| 初始 | — | `0` | `2` | `7, 9` |
| 前端插入 `4` | `7` | `7` | `3` | `4, 7, 9` |
| 后端插入 `6` | `2` | `7` | `4` | `4, 7, 9, 6` |
| 后端取走 `6` | `2` | `7` | `3` | `4, 7, 9` |
| 前端取走 `4` | `7` | `0` | `2` | `7, 9` |

前端插入要先退一格，前端删除要先读再前进一格。容量为 $C$ 时，退一格写作 `(front - 1 + C) % C`。加上 `C`，是为了让 `front = 0` 时也能得到合法下标 `C - 1`。

后端操作不动 `front`。插入时要跨过全部 `length` 项，写到 `(front + length) % C`。删除时要读的是最后一项本身，只跨过前面 `length - 1` 项，所以读 `(front + length - 1) % C`。这两次虽然都访问了下标 `2`，用的却分别是操作前的长度 `3` 和 `4`。

>[!NOTE] 接口约定
>
> 非空时 `front` 指向队头元素，`length` 是元素个数，`0 <= length <= DEQUE_CAPACITY`。满时不能插入，空时不能删除或查看；失败返回 `false`，不改变双端队列或输出值。

##### 代码实现

```c
#define DEQUE_CAPACITY 8

typedef struct
{
    int data[DEQUE_CAPACITY];
    int front;
    int length;
} Deque;

void deque_init(Deque *deque)
{
    deque->front = 0;
    deque->length = 0;
}

bool deque_empty(const Deque *deque)
{
    return deque->length == 0;
}

bool deque_full(const Deque *deque)
{
    return deque->length == DEQUE_CAPACITY;
}

int deque_length(const Deque *deque)
{
    return deque->length;
}

bool deque_push_back(Deque *deque, int value)
{
    if (deque_full(deque))
        return false;
    deque->data[(deque->front + deque->length) % DEQUE_CAPACITY] = value;
    ++deque->length;
    return true;
}

bool deque_push_front(Deque *deque, int value)
{
    if (deque_full(deque))
        return false;
    deque->front = (deque->front - 1 + DEQUE_CAPACITY) % DEQUE_CAPACITY;
    deque->data[deque->front] = value;
    ++deque->length;
    return true;
}

bool deque_pop_front(Deque *deque, int *out)
{
    if (deque_empty(deque))
        return false;
    *out = deque->data[deque->front];
    deque->front = (deque->front + 1) % DEQUE_CAPACITY;
    --deque->length;
    return true;
}

bool deque_pop_back(Deque *deque, int *out)
{
    if (deque_empty(deque))
        return false;
    *out = deque->data[(deque->front + deque->length - 1) % DEQUE_CAPACITY];
    --deque->length;
    return true;
}

bool deque_front(const Deque *deque, int *out)
{
    if (deque_empty(deque))
        return false;
    *out = deque->data[deque->front];
    return true;
}

bool deque_back(const Deque *deque, int *out)
{
    if (deque_empty(deque))
        return false;
    *out = deque->data[(deque->front + deque->length - 1) % DEQUE_CAPACITY];
    return true;
}
```

##### 复杂度分析

四种插入、删除与两种查看都只做常数次下标运算，$O(1)$；环绕靠取模完成，不需要搬移元素。容量固定为 `DEQUE_CAPACITY`。

#### 滑动窗口最大值

##### 算法思想

在 `[1, 3, -1, -3, 5]` 上框住连续三个数，每次把框向右移一格。这个框叫作**滑动窗口**。我们想依次求出 `[1, 3, -1]`、`[3, -1, -3]`、`[-1, -3, 5]` 的最大值。

每移一次就从头扫一遍窗口，许多数会看上好几次。我们先试着只记住最大值 `3`。移到第二个窗口，`3` 还在，和新来的 `-3` 比一下就够了。再移一次，`3` 出去了。要是新来的数比 `-1` 还小，我们就得回头找剩下的数里谁最大。

哪些数值得留下来，等将来最大值离开时接替它呢？看最早读到的 `1` 和 `3`。从 `3` 进来起，只要窗口里还有 `1`，就一定也有 `3`，因为窗口只往右走，`3` 比 `1` 更晚离开。既然 `3` 又比 `1` 大，以后就不必再考虑 `1` 了。两个数相等时也可以只留较新的那个。

因此，每来一个数，我们从队尾开始删掉不大于它的候选值。遇到第一个比它大的数就停，把新数接在后面。这样队里的值始终从前往后严格递减，队头就是最大的。这样的队列叫作**单调队列**。

为了知道谁已经离开窗口，队里实际存的是**下标**。处理到下标 `i` 时，长度为 `window` 的窗口最左边是 `i - window + 1`，所以凡是 `index <= i - window` 的都该删掉。下标按到达次序递增，过期的只会在队头。我们先清队头，再清队尾，最后加入新下标。

| 读到的下标和值 | 从队头删去的下标 | 从队尾依次删去的下标 | 本轮结束后的下标 | 对应的值 | 本轮输出 |
| --- | --- | --- | --- | --- | --- |
| `0: 1` | — | — | `0` | `1` | 窗口未满 |
| `1: 3` | — | `0` | `1` | `3` | 窗口未满 |
| `2: -1` | — | — | `1, 2` | `3, -1` | `3` |
| `3: -3` | — | — | `1, 2, 3` | `3, -1, -3` | `3` |
| `4: 5` | `1` | `3, 2` | `4` | `5` | `5` |

最后一轮，`3` 离开是因为下标 `1` 已经过期；`-3` 和 `-1` 还在窗口里，却都不可能再胜过 `5`。两种删除各有理由。即使一个候选后来也被删掉，替代它的数仍然至少一样大、离开得更晚，所以队头不会漏掉当前最大值。

还有一个先后次序上的好处。若输入一直递减，队尾一个也删不掉，队里能积满整个窗口。若队列容量恰好等于窗口长度，先放新下标就会失败。先删过期下标，队里至多还剩 `window - 1` 项，总能给新下标留一格。

> [!NOTE] 接口约定
>
> 要求 `1 <= window <= count` 且 `window <= DEQUE_CAPACITY`（入队前至多保留 `window - 1` 个下标，因此入队不会失败）。`values` 提供 `count` 个元素，`out` 至少要有 `count - window + 1` 个单元，两数组不得重叠。返回写入的窗口个数，窗口长度不合法时返回 `-1` 且不写 `out`。

##### 代码实现

```c
int sliding_window_max(const int *values, int count, int window, int *out)
{
    if (window <= 0 || window > count || window > DEQUE_CAPACITY)
        return -1;
    Deque deque;
    deque_init(&deque);
    int written = 0;
    for (int i = 0; i < count; ++i)
    {
        int index = 0;
        while (deque_front(&deque, &index) && index <= i - window) deque_pop_front(&deque, &index);
        while (deque_back(&deque, &index) && values[index] <= values[i])
            deque_pop_back(&deque, &index);
        deque_push_back(&deque, i);
        if (i >= window - 1)
        {
            deque_front(&deque, &index);
            out[written++] = values[index];
        }
    }
    return written;
}
```

##### 复杂度分析

若每个窗口都扫描一遍，时间上界为 $O(n\cdot\text{window})$。现在，最后一轮虽然连删了三项，但这三项以后都不会再被删第二次。每个下标入队一次，至多从某一端出队一次，全部轮次合计耗时 $O(n)$。队列同时使用 $O(\text{window})$ 个槽，本实现预留 `DEQUE_CAPACITY` 个槽。

### 链队列

本章的定长循环数组解决了假上溢，但不能超过预定容量。若无法预知元素峰值，可以改用 **链队列**：在单链表的尾部插入、头部删除，按需分配结点。它不受固定槽数限制，但仍须处理分配失败。

```c
typedef struct QueueNode
{
    int data;
    struct QueueNode *next;
} QueueNode;

typedef struct
{
    QueueNode *front;
    QueueNode *rear;
} LinkQueue;
```

#### 算法思想

链栈把插入和删除都放在链首。队列却要用到两端，我们把哪一端留给删除呢？单链表删尾要找前驱，删头却能直接得到后继。所以我们从链首出队，在链尾入队，另记一个指向尾结点的指针，入队也就不用从头走到尾了。

这里又见到了 `front` 和 `rear`，但它们和循环数组里的下标含义不同。我们在链首放一个不存数据的**头结点**，让 `front` 始终指向它。要读队头，就再沿 `front->next` 走一步。`rear` 直接指向最后一个结点，空队时最后一个结点就是头结点。

| 操作后 | 从 `front` 出发看到的链 | `rear` 指向 |
| --- | --- | --- |
| 初始化 | `头 → NULL` | 头结点 |
| 入队 `4` | `头 → 4 → NULL` | `4` |
| 入队 `7` | `头 → 4 → 7 → NULL` | `7` |
| 出队 `4` | `头 → 7 → NULL` | `7` |
| 出队 `7` | `头 → NULL` | 头结点 |

第一次入队和以后每次入队做的是同一件事：让 `rear->next` 指向新结点，再把 `rear` 移到新结点上。队空时，这恰好会把第一项接到头结点后面。判空也只要看 `front == rear`。

出队时要特别留意最后两行。摘下 `4`，队尾还是 `7`，可以不动 `rear`。摘下 `7` 时若仍照办，释放 `7` 后，下一次入队就会通过 `rear->next` 往已释放的内存里写。我们得在释放之前看一眼：被摘下的结点没有后继，就把 `rear` 退回头结点。

清空整个队列时，我们逐个释放数据结点，仍留下头结点，让 `rear` 指回它。以后还可以接着入队。只有销毁队列时，才把头结点也释放掉。

> [!NOTE] 接口约定
>
> | 接口 | 参数与结果 |
> | --- | --- |
> | `link_queue_init` | 初始化调用者提供的队列，为其分配头结点；分配失败时返回 `false`，队列不可使用，调用者无须清理。 |
> | `link_queue_enqueue` | 仅因内存分配失败而失败，此时队列不变。 |
> | `link_queue_dequeue`、`link_queue_front` | 队空时失败，不写输出参数；成功时 `out` 取得队头值。`out` 须指向有效的 `int`。 |
> | `link_queue_clear` | 释放全部数据结点，保留头结点，队列恢复为空，可继续复用。 |
> | `link_queue_destroy` | 在清空之上再释放头结点；此后不得再使用该队列。 |
>
> 数据结点的所有权始终在队列内部：调用者拿到的是值的副本，不是结点。

#### 代码实现

```c
#include <stdlib.h>

bool link_queue_init(LinkQueue *queue)
{
    QueueNode *sentinel = malloc(sizeof(*sentinel));
    if (sentinel == NULL)
        return false;
    sentinel->next = NULL;
    queue->front = sentinel;
    queue->rear = sentinel;
    return true;
}

bool link_queue_empty(const LinkQueue *queue)
{
    return queue->front == queue->rear;
}

bool link_queue_enqueue(LinkQueue *queue, int value)
{
    QueueNode *node = malloc(sizeof(*node));
    if (node == NULL)
        return false;
    node->data = value;
    node->next = NULL;
    queue->rear->next = node;
    queue->rear = node;
    return true;
}

bool link_queue_dequeue(LinkQueue *queue, int *out)
{
    if (link_queue_empty(queue))
        return false;
    QueueNode *first = queue->front->next;
    *out = first->data;
    queue->front->next = first->next;
    if (first->next == NULL)
        queue->rear = queue->front;
    free(first);
    return true;
}

bool link_queue_front(const LinkQueue *queue, int *out)
{
    if (link_queue_empty(queue))
        return false;
    *out = queue->front->next->data;
    return true;
}

void link_queue_clear(LinkQueue *queue)
{
    QueueNode *node = queue->front->next;
    while (node != NULL)
    {
        QueueNode *next = node->next;
        free(node);
        node = next;
    }
    queue->front->next = NULL;
    queue->rear = queue->front;
}

void link_queue_destroy(LinkQueue *queue)
{
    link_queue_clear(queue);
    free(queue->front);
}
```

**摘下结点不等于释放结点。** 假设队列只剩一个值为 `7` 的结点，出队时 `first` 和 `rear` 起初都指向它：

| 做到哪一步 | 队列与结点的状态 |
| --- | --- |
| `queue->front->next = first->next` | `first->next` 为 `NULL`，所以头结点不再指向 `7`。`7` 已经离开队列，但还没释放，仍可通过 `first` 访问。 |
| `if (first->next == NULL)` | 被摘下的结点没有后继，说明刚删掉的是最后一项，因此把 `rear` 改回头结点。 |
| `free(first)` | `7` 的内存已释放。此后再用 `first->next` 读取它，就是 **悬垂访问**，在 C 中属于未定义行为。 |

改链只写头结点的 `next`，不改 `7` 自己的 `next`。因此改链前后都可以读 `first->next`；真正的限制是 **必须在 `free(first)` 之前读**。`link_queue_clear` 则从首个数据结点起逐个释放，保留头结点，因此清空后的队列与刚初始化的队列状态完全相同。

#### 复杂度分析

头尾指针直接给出操作位置，无须遍历。按一次分配或释放计为常数时间，入队、出队、取队头和判空都是 $O(1)$；清空与销毁要逐结点释放，耗时 $O(n)$。链队列没有预留容量，但每个数据结点要多存一个链接。

## 栈与队列的相互模拟

现在我们把数组和链表都收起来，只许使用已经写好的进栈、出栈或入队、出队等操作。假如手里只有栈，能不能让最早放进去的 `1` 比后来放进去的 `2` 先出来？反过来，只有队列时，又怎样让 `2` 先出来？

### 用两个栈模拟队列

#### 算法思想

把 `1, 2` 依次压入栈 `in`，想拿到 `1`，就得先把 `2` 拿开。我们找另一个空栈 `out` 暂存 `2`。现在 `1` 露出来了，把它也压进 `out`。这样，最后压进 `out` 的恰好是最早进入 `in` 的 `1`。

![两个栈模拟队列：先把 2 从 in 搬到 out，再把 1 压在 2 上面](./data-structure-03-stack-queue/queue-by-stacks.png)

沿图看 `out` 的栈顶。搬完第一项时，栈顶还是 `2`，若这时就出队，顺序就错了。只有把 `in` 全部倒完，原来在栈底的 `1` 才会来到 `out` 的栈顶。

从这里接着做。我们把两个栈都写成右端为栈顶，最后一列则把下一项要出队的值写在左边。

| 操作后 | `in` | `out` | 从队头到队尾 |
| --- | --- | --- | --- |
| 图中刚倒完 | 空 | `2, 1` | `1, 2` |
| 取走 `1` | 空 | `2` | `2` |
| 入队 `3, 4` | `3, 4` | `2` | `2, 3, 4` |
| 取走 `2` | `3, 4` | 空 | `3, 4` |
| 查看队头，倒栈 | 空 | `4, 3` | `3, 4` |

第三行，假如我们又把 `in` 倒过来，`3` 就会压住等得更久的 `2`。所以**只有需要读队头而 `out` 又空了时，才把 `in` 全部倒过去**。平时入队只管压入 `in`。

这样，每次操作结束后，先从栈顶到栈底读 `out`，再从栈底到栈顶读 `in`，合起来就是整个队列。倒栈只把后一段变成前一段，队列的先后次序没变。

> [!NOTE] 接口约定
>
> 两个栈各有 `SEQ_CAPACITY` 个槽，队列最多可以存 `2 * SEQ_CAPACITY` 个元素，但能否入队只取决于 `in` 是否有空位：`in` 满时，哪怕 `out` 全空，`qbs_enqueue` 也返回 `false`，队列不变。此时先调用 `qbs_front`，可把满的 `in` 全部倒进空的 `out`；虽然队列长度没变，却又能向 `in` 入队。倒栈不会失败，因为目标栈为空，且两栈等容量。
>
> `qbs_front` 不改变队列的逻辑内容，但可能倒栈，所以不能接收 `const` 队列。`qbs_front` 和 `qbs_dequeue` 的输出参数不得与队列存储重叠；队列为空时，两者都返回 `false`，不写输出。

#### 代码实现

```c
typedef struct
{
    SeqStack in;
    SeqStack out;
} QueueByStacks;

void qbs_init(QueueByStacks *queue)
{
    seq_init(&queue->in);
    seq_init(&queue->out);
}

bool qbs_empty(const QueueByStacks *queue)
{
    return seq_empty(&queue->in) && seq_empty(&queue->out);
}

int qbs_length(const QueueByStacks *queue)
{
    return seq_length(&queue->in) + seq_length(&queue->out);
}

static void qbs_transfer(QueueByStacks *queue)
{
    if (!seq_empty(&queue->out))
        return;
    int value = 0;
    while (seq_pop(&queue->in, &value)) seq_push(&queue->out, value);
}

bool qbs_enqueue(QueueByStacks *queue, int value)
{
    return seq_push(&queue->in, value);
}

bool qbs_dequeue(QueueByStacks *queue, int *out)
{
    qbs_transfer(queue);
    return seq_pop(&queue->out, out);
}

bool qbs_front(QueueByStacks *queue, int *out)
{
    qbs_transfer(queue);
    return seq_peek(&queue->out, out);
}
```

#### 复杂度分析

如果 $n$ 项都在 `in` 里，第一次看队头就要搬 $n$ 项，单次取队头或出队最坏要花 $O(n)$ 时间。不过，再看多少次队头，都不必重新搬这批元素。

从空队开始，跟踪任意一项：它被压入 `in` 一次，至多从 `in` 弹出并压入 `out` 一次，再从 `out` 弹出一次。做 $m$ 次队列操作，至多有 $m$ 项入队，所以所有搬移加起来也只要 $O(m)$ 时间。再算上每次操作本身的常数开销，总时间仍是 $O(m)$。

把总时间分摊到每次操作，出队和查看队头的**均摊时间**都是 $O(1)$。这里不必假定哪种操作更常出现，任何从空队开始的操作序列都满足这个总量界限。入队本身每次就是 $O(1)$。辅助空间是两个栈的固定容量。

### 用两个队列模拟栈

#### 算法思想

反过来，我们希望从队头取到最新的一项。假设队列 `main` 里已有 `1`，直接把 `2` 接到队尾，下一次取出的仍是 `1`。我们没法往队头插，但可以让 `2` 成为另一个空队列 `helper` 的第一项，再把 `1` 接到它后面。

![两个队列模拟栈：新值 2 先进 helper，旧值 1 接到它后面，交换角色后 2 成为 main 的队头](./data-structure-03-stack-queue/stack-by-queues.png)

从左往右看图。`2` 先进入空的 `helper`，随后 `1` 从 `main` 出队，排到 `2` 后面。最后交换两个队列的角色，新 `main` 的队头就是栈顶 `2`，旧 `main` 已经空了，正好供下一轮使用。

再压入 `3` 时，先让 `3` 单独排在 `helper` 里，接着依次搬来 `2` 和 `1`，得到 `3, 2, 1`。原有元素经过一次出队、入队，彼此的次序没有改变，只是都排到了新元素后面。因此每次压栈后，从 `main` 的队头读到队尾就是从栈顶读到栈底。出栈只需从 `main` 取走第一项。

> [!NOTE] 接口约定
>
> `helper` 在每次入栈结束时都是空队列，这是「先放新元素、再搬旧元素」顺序成立的前提。`main` 已满时入栈返回 `false`，栈不变；由于 `helper` 为空且 `main` 未满，搬移过程不会失败。空栈时 `sbq_pop` 和 `sbq_peek` 都返回 `false`，不写输出参数；成功时前者移除栈顶，后者只读取它。

#### 代码实现

```c
typedef struct
{
    LenQueue main;
    LenQueue helper;
} StackByQueues;

void sbq_init(StackByQueues *stack)
{
    len_init(&stack->main);
    len_init(&stack->helper);
}

bool sbq_empty(const StackByQueues *stack)
{
    return len_empty(&stack->main);
}

int sbq_length(const StackByQueues *stack)
{
    return len_length(&stack->main);
}

bool sbq_push(StackByQueues *stack, int value)
{
    if (len_full(&stack->main) || !len_enqueue(&stack->helper, value))
        return false;
    int moved = 0;
    while (len_dequeue(&stack->main, &moved)) len_enqueue(&stack->helper, moved);
    LenQueue swapped = stack->main;
    stack->main = stack->helper;
    stack->helper = swapped;
    return true;
}

bool sbq_pop(StackByQueues *stack, int *out)
{
    return len_dequeue(&stack->main, out);
}

bool sbq_peek(const StackByQueues *stack, int *out)
{
    return len_front(&stack->main, out);
}
```

#### 复杂度分析

连续压入 `1, 2, 3`，三次分别搬了 $0,1,2$ 项。若交换队列角色只花常数时间，已有 $n$ 项时再压一项要搬 $n$ 项，单次为 $O(n)$；从空栈连续压入 $n$ 项，搬移总数为 $0+1+\cdots+(n-1)=n(n-1)/2$，总时间为 $O(n^2)$。出栈、取栈顶、判空和求长度则始终只需 $O(1)$ 时间。

这里的代码交换的是两个结构体，连同里面的定长数组一起复制。若把队列容量 $C$ 也看作变量，每次成功入栈还得另算 $O(C)$ 的复制时间。两个定长队列用来保存元素，交换时的临时结构体也占一个队列的空间。

## 栈的应用：括号匹配

`([])` 和 `([)]` 里各有一对圆括号和一对方括号。要是只数每种括号有几个，两串就没有区别。可把它们读到第三个字符，差别就出来了。

### 括号序列的合法性判断

#### 算法思想

读完 `([`，外面一层圆括号还没合上，里面又开了一层方括号。要关掉外层，得先关掉内层。也就是说，我们最先需要找到的是**最近一个还没配对的左括号**。

我们把三种左括号都压进同一个栈。读到右括号，只拿栈顶来配，不到更深处去找。

| 已读到 | 读完后还没配对的左括号（右端为栈顶） | 接下来能关哪一层 |
| --- | --- | --- |
| `(` | `(` | 圆括号 |
| `([` | `( [` | 方括号 |
| `([]` | `(` | 圆括号 |
| `([])` | 空 | 没有待关闭的层 |

如果第三个字符换成 `)`，虽然栈底确实有一个 `(`，可中间还隔着 `[`。越过它去配对就会让两层交叉，所以 `([)]` 在这里就能判错。若读到右括号时栈已经空了，连一个待配的左括号也没有，同样要判错。

还有一种错误要读到最后才知道。`(()` 中唯一的右括号配上了第二个左括号，可第一个左括号仍留在栈中。只有中途每次都配对成功，结束时栈也为空，整个串才匹配。

> [!NOTE] 接口约定
>
> 输入是以 `\0` 结尾的字符串；三种括号之外的字符一律忽略。嵌套深度超过 `BRACKET_CAPACITY` 时返回 `false`（本实现把「放不下」也视为不匹配）。函数不修改输入。

#### 代码实现

```c
#define BRACKET_CAPACITY 1024

bool bracket_match(const char *text)
{
    char stack[BRACKET_CAPACITY];
    int top = -1;
    for (int i = 0; text[i] != '\0'; ++i)
    {
        char c = text[i];
        if (c == '(' || c == '[' || c == '{')
        {
            if (top == BRACKET_CAPACITY - 1)
                return false;
            stack[++top] = c;
        }
        else if (c == ')' || c == ']' || c == '}')
        {
            if (top < 0)
                return false;
            char open = stack[top--];
            bool paired =
                (c == ')' && open == '(') || (c == ']' && open == '[') || (c == '}' && open == '{');
            if (!paired)
                return false;
        }
    }
    return top < 0;
}
```

#### 复杂度分析

设字符串长度为 $n$。每个字符至多入栈、出栈一次，时间 $O(n)$；栈最多同时存放与嵌套深度相同数量的左括号，最坏 $O(n)$；本实现预留 `BRACKET_CAPACITY` 个槽。

### 最长合法括号子串

#### 算法思想

**题目**　给定只含 `(` 与 `)` 的字符串，求其中最长的连续、合法的括号子串的长度。

**思路**　整个串不匹配时，里面仍然可能有合法的一段。例如 `()(()`，开头和结尾各有一对 `()`，中间却隔着一个没配上的 `(`。若只统计成功配成了几对，会算出长度 `4`，而实际上最长只有 `2`。

把这五个字符编上下标 `0` 到 `4`。读到最后一个 `)`，它配上的是下标 `3` 的 `(`。再往左看，下标 `2` 的 `(` 还没配上。以当前位置结尾的合法串不能把它包括进来，所以最远只能从下标 `3` 开始。长度就是 `4 - 2 = 2`。

现在我们需要知道的是**最近的那个没配上的括号在哪里**。因此栈里改存下标。栈底专门记最近一个无法配对的右括号的位置，刚开始还没有这样的右括号，就记 `-1`，相当于在串首之前画一道界线。栈底上面依次放还没配上的左括号的下标。

读到左括号就压栈。读到右括号，先弹掉栈顶，看看弹掉的是什么：

- 栈空了，刚才弹掉的只是界线，没有左括号可配。这一个右括号就是新的界线，把它的下标放回栈底。
- 栈没空，刚才弹掉的是与当前右括号配对的左括号。新栈顶 `j` 或者是另一个尚未配对的左括号，或者是栈底的界线。从 `j + 1` 到当前位置 `i`，所有括号都已经在这一段内配好对了，再往左就会包含那一个没配上的括号。因此以 `i` 结尾的最长合法串长度为 `i - j`。

拿 `)()())` 试一遍。表中把栈底的界线也写出来，右端是栈顶。

| 下标 | 字符 | 处理后的栈 | 以这里结尾的合法串最长有多长 | 到目前为止的最大长度 |
| --- | --- | --- | --- | --- |
| 初始 | — | `-1` | — | `0` |
| `0` | `)` | `0` | 配不上，换界线 | `0` |
| `1` | `(` | `0, 1` | `0` | `0` |
| `2` | `)` | `0` | `2 - 0 = 2` | `2` |
| `3` | `(` | `0, 3` | `0` | `2` |
| `4` | `)` | `0` | `4 - 0 = 4` | `4` |
| `5` | `)` | `5` | 配不上，换界线 | `4` |

下标 `4` 的右括号只配掉了下标 `3` 的左括号，为什么长度能算到 `4`？因为弹栈后露出来的是 `0`，中间没有别的界线，前一对 `()` 也能接进来。反过来，若串从 `()` 开始，读到下标 `1` 时露出的是 `-1`，长度 `1 - (-1) = 2`，也不必为串首另写一种算法。

每个非空合法串都以右括号结尾。我们已经在每个可能的结尾求过最长长度，取其中最大值就不会遗漏答案。

> [!NOTE] 接口约定
>
> 输入须以 `\0` 结尾，长度不超过 `BRACKET_CAPACITY - 1`；返回最长合法子串的长度，空串返回 `0`。

#### 代码实现

```c
int longest_valid_brackets(const char *text)
{
    int stack[BRACKET_CAPACITY];
    int top = 0;
    int best = 0;
    stack[0] = -1;
    for (int i = 0; text[i] != '\0'; ++i)
    {
        if (text[i] == '(')
        {
            stack[++top] = i;
        }
        else if (text[i] == ')')
        {
            --top;
            if (top < 0)
            {
                top = 0;
                stack[0] = i;
            }
            else
            {
                int length = i - stack[top];
                if (length > best)
                    best = length;
            }
        }
    }
    return best;
}
```

#### 复杂度分析

每个下标至多进栈、出栈一次，时间 $O(n)$。最多同时暂存 $O(n)$ 个下标，本实现预留 `BRACKET_CAPACITY` 个槽。

## 栈的应用：表达式求值与转换

我们把 `8 - 3` 写在纸上。要是表达式到此结束，答案就是 `5`。现在先别算，看看接着写下去会怎样。

| 接着写什么 | 完整的式子 | 第一步算什么 | 结果 |
| --- | --- | --- | --- |
| `- 2` | `8 - 3 - 2` | `8 - 3` | `3` |
| `* 2` | `8 - 3 * 2` | `3 * 2` | `2` |

如果一看到 `3` 就算出 `5`，第二行会变成 `5 * 2 = 10`。问题在于，减号右边的数还不一定读完了。第二行真正要减去的是整个 `3 * 2`。

这里 `8` 和 `3` 这样的数叫作**操作数**，`-` 和 `*` 叫作**运算符**。一次要用两个操作数的运算符叫作**二元运算符**。把运算符写在两个操作数中间的式子，叫作**中缀表达式**。一个操作数本身也可以是一整个子表达式。

没有括号隔开时，决定哪类运算先做的规则叫作**优先级**。本节只讨论四种二元运算，代码用两个整数表示它们的优先级。

| 运算符 | `precedence` 返回值 | 例子 |
| --- | --- | --- |
| `*`、`/`（乘、除） | `2`，较高 | `8 / 2 + 1` 先算 `8 / 2` |
| `+`、`-`（加、减） | `1`，较低 | `8 - 3 * 2` 先算 `3 * 2` |

同一行里的运算符优先级相等，按 **从左到右** 的顺序结合。例如 `8 / 4 * 2` 是 `(8 / 4) * 2`，不是 `8 / (4 * 2)`。圆括号不是第三级运算符，而是划定比较范围的边界：在 `(8 - 3) * 2` 中，先算括号内的减法，再算括号外的乘法。

>[!NOTE] 接口约定
>
> 本节的三个接口接收字符串，记号之间用空格分隔，例如 `8 - 3 * ( 4 - 2 )`，圆括号也各占一个记号。两个求值接口只接受非负整数字面量和二元 `+ - * /`；不处理一元负号。减法可以产生负的中间结果，整数除法按 C11 向零截断。中缀转后缀不对操作数求值。

### 共用的记号与算术操作

我们先把输入切成一个个**记号**，也就是每次要完整读入的单位。例如 `12 + ( 3 * 4 )` 的开头是一个数 `12`，不能拆成 `1` 和 `2`。`next_token` 跳过空格，记下这一段的起点 `begin` 和字符数 `count`，下次再从 `cursor` 指示的地方继续读。

接下来检查中缀式的写法。上一节的括号匹配能放过 `1 + ( ) 2`，可是括号里面连一个数都没有。我们还得记住读到这里，式子是缺一个操作数，还是已经有了一个可以拿来运算的值。

| 刚读完的部分 | `expect_operand` | 下一步允许读到什么 |
| --- | --- | --- |
| 还没开始，或刚读完 `1 +` | `true` | 一个操作数或 `(` |
| `1 + (` | `true` | 一个操作数或 `(`，不能马上读 `)` |
| `1 + ( 3` | `false` | 二元运算符、`)`，或到达输入末尾再检查括号 |
| `1 + ( 3 )` | `false` | 和读完一个数相同 |

从最后一行看，整个括号合起来就像一个数。若接着再写一个 `2`，两个操作数之间就少了运算符。`1 2 +` 作为中缀式也会在第二个数处被拒绝。反过来，`1 +` 读到末尾仍然缺一个操作数，也不能算结束。至于有没有多余的右括号或遗漏的左括号，仍要靠栈来判断。

`infix_token` 只检查这类次序，用 `\0` 表示读到的是操作数，原文仍由 `begin` 和 `count` 指出。这样转写表达式时可以保留名字，真正求值时才由 `parse_nonnegative` 逐位读数。例如读过 `1` 再读 `2`，原值乘十再加二才得到 `12`。

还有一个容易忽略的先后次序。若先用 `int` 算 `INT_MAX + 1`，再检查是否超界，做加法时就已经发生了有符号整数溢出。这里按常见的 32 位 `int`、64 位 `long long` 讲解，先把一个操作数转为足够宽的 `long long`，在宽类型中运算，再检查能否放回 `int`。逐位读数时也要留出这部分余量。除数是否为零则必须在做除法之前检查。

```c
#include <limits.h>
#include <stddef.h>
#include <string.h>

#define INFIX_TOKENS 256
#define POSTFIX_CAPACITY 1024

static int precedence(char op)
{
    if (op == '*' || op == '/')
        return 2;
    return 1;
}

static bool is_operator(char op)
{
    return op == '+' || op == '-' || op == '*' || op == '/';
}

static bool next_token(const char **cursor, const char **begin, size_t *count)
{
    const char *scan = *cursor;
    while (*scan == ' ') ++scan;
    if (*scan == '\0')
    {
        *cursor = scan;
        return false;
    }
    *begin = scan;
    while (*scan != '\0' && *scan != ' ') ++scan;
    *count = (size_t)(scan - *begin);
    *cursor = scan;
    return true;
}

static bool infix_token(const char *begin, size_t count, bool *expect_operand, char *symbol)
{
    char token = begin[0];
    if (count != 1 || (token != '(' && token != ')' && !is_operator(token)))
        token = '\0';  // 用 '\0' 表示操作数，原记号仍由 begin 和 count 描述。
    if (*expect_operand != (token == '(' || token == '\0'))
        return false;
    *expect_operand = token != ')' && token != '\0';
    *symbol = token;
    return true;
}

static bool parse_nonnegative(const char *text, size_t count, int *value)
{
    long long result = 0;
    for (size_t i = 0; i < count; ++i)
    {
        if (text[i] < '0' || text[i] > '9')
            return false;
        result = result * 10 + (text[i] - '0');
        if (result > INT_MAX)
            return false;
    }
    *value = (int)result;
    return true;
}

static bool compute(char op, int left, int right, int *out)
{
    long long result = 0;
    switch (op)
    {
        case '+':
            result = (long long)left + right;
            break;
        case '-':
            result = (long long)left - right;
            break;
        case '*':
            result = (long long)left * right;
            break;
        case '/':
            if (right == 0)
                return false;
            result = (long long)left / right;
            break;
        default:
            return false;
    }
    if (result < INT_MIN || result > INT_MAX)
        return false;
    *out = (int)result;
    return true;
}
```

### 中缀表达式求值

#### 算法思想

回到 `8 - 3 * 2`。减法要等乘法，等乘法做完，又得记得回来做减法。我们把暂时不能做的运算放进**运算符栈**，把读到的数和算出的中间结果放进**操作数栈**。后面也把操作数栈简称为值栈。

假设这三个数都读完了。值栈从底到顶是 `8, 3, 2`，运算符栈从底到顶是 `-, *`。乘号在最上面，它要用的两个数恰好也是最后压进去的两个。先取出 `2`，再取出 `3`，把 `3 * 2` 的结果 `6` 压回去，值栈变成 `8, 6`。这样，整段乘法就被一个数替代了。

接下来取出减号。先弹出来的是 `6`，后弹出来的是 `8`。若按弹出的先后写成 `6 - 8`，结果就反了。因为读入时先读左边、后读右边，所以**先弹出的值放在运算符右边，后弹出的值放在左边**。算完 `8 - 6`，值栈只剩 `2`。

我们把「取一个运算符、取两个数、算完压回一个数」叫作**结算一次**。代码里的 `settle` 就做这件事，还要检查数够不够用、计算能否成功。现在只剩一个问题：读到哪里，可以肯定栈顶的运算该结算了？

##### 新运算符来了，先看旧运算能不能做

刚读完 `8 - 3`，新来的 `*` 要先用 `3`，所以旧减号得等一等。换成新来的 `-`，情况就不同了。`8 - 3 - 2` 按从左到右的顺序结合，旧减法要先做。若两个减号都留到最后才弹栈，后一个反而先算，得到的会是 `8 - (3 - 2) = 7`。

因此，读到数就压入值栈。读到新运算符时，先别压栈，用它和栈顶的旧运算符比较。只要旧运算符的优先级**高于或等于**新的，就先结算旧的。结算一次，下面可能又露出一个该做的运算，所以要拿着**同一个新符号**继续比较。直到栈空、遇到左括号或栈顶优先级较低，才把新符号压进去。

我们给刚才的式子添上 `- 1`，得到 `8 - 3 * 2 - 1`。两个栈都是右端为栈顶。下表特意把读到第二个减号时的动作拆开，这几步之间没有再读新记号。

| 本步动作 | 动作后的值栈 | 动作后的运算符栈 | 还拿在手里的符号 |
| --- | --- | --- | --- |
| 读 `8`，压入值栈 | `8` | 空 | — |
| 读 `-`，没有旧运算，压栈 | `8` | `-` | — |
| 读 `3` | `8, 3` | `-` | — |
| 读 `*`，它比 `-` 优先，压栈 | `8, 3` | `-, *` | — |
| 读 `2` | `8, 3, 2` | `-, *` | — |
| 读第二个 `-`，先算 `3 * 2` | `8, 6` | `-` | 新 `-` |
| 新旧减号同级，再算 `8 - 6` | `2` | 空 | 新 `-` |
| 栈中已无旧运算，压入新减号 | `2` | `-` | — |
| 读 `1` | `2, 1` | `-` | — |
| 输入结束，算 `2 - 1` | `1` | 空 | — |

最后一行没有新的运算符来作比较。但输入已经结束，不会再有优先级更高的运算来取走右边的数了，剩下的运算就可以从栈顶开始依次完成。

##### 括号只划边界，不参与结算

把刚才乘法右边的 `2` 换成 `( 4 - 2 )`，得到 `8 - 3 * ( 4 - 2 )`。读到里面的减号时，若直接拿它跟外面的 `*` 比，就会先算 `3 * 4`。可是 `4` 只是括号里的一部分，乘法要等整个括号算完。

所以读到 `(` 时，把它压到运算符栈里。里面的运算符往下比较，碰到 `(` 就停。读到 `)` 时，只结算最近一个 `(` 上方的运算，再把这一个 `(` 弹掉。`)` 本身不用入栈。

![读到右括号前后：只结算括号内的 4 减 2，运算符栈仍保留外层的减号与乘号](./data-structure-03-stack-queue/infix-parenthesis.png)

先看图里读到 `)` 之前的两个栈。值栈有 `8, 3, 4, 2`，运算符栈有 `-, *, (, -`。高亮的减号用掉 `4` 和 `2`，把结果 `2` 压回，露出的栈顶正是 `(`。把它拿走，值栈就是 `8, 3, 2`，运算符栈就是 `-, *`。这和直接读完 `8 - 3 * 2` 后的状态一模一样。

这里先停下来，是因为我们只知道括号里的式子结束了。接着读到整个输入结束，才依次算出 `3 * 2 = 6` 和 `8 - 6 = 2`。有些教材在纸上用 `#` 标记输入结束，它不参加运算，也不用写进下面的输入串。

若读到 `)` 却一直找不到 `(`，就多了右括号。若输入已经结束，栈中还有 `(`，就缺了右括号。正常结束时，运算符栈应当为空，值栈里恰好留下一个数。

> [!NOTE] 接口约定
>
> `infix` 是以 `\0` 结尾的字符串。每个记号都要用空格隔开，例如 `"8 - 3 * ( 4 - 2 )"`，其中 `4` 和左括号是两个记号。操作数须是不超过 `INT_MAX` 的非负整数字面量。
>
> `out` 指向可写的 `int`，不得与输入重叠。只有求值成功才会写入 `*out`。表达式为空、记号次序非法、括号不配对、任一栈所需槽数超过 `INFIX_TOKENS`、除数为零或运算结果超出 `int` 范围时，返回 `false`，`*out` 保持不变。

#### 代码实现

```c
static bool settle(char *ops, int *op_top, int *values, int *value_top)
{
    char op = ops[(*op_top)--];
    if (*value_top < 1)
        return false;
    int right = values[(*value_top)--];
    int left = values[(*value_top)--];
    int result = 0;
    if (!compute(op, left, right, &result))
        return false;
    values[++(*value_top)] = result;
    return true;
}

bool infix_eval(const char *infix, int *out)
{
    int values[INFIX_TOKENS];
    char ops[INFIX_TOKENS];
    int value_top = -1;
    int op_top = -1;
    const char *cursor = infix;
    const char *begin = NULL;
    size_t count = 0;
    bool expect_operand = true;
    while (next_token(&cursor, &begin, &count))
    {
        char token = '\0';
        if (!infix_token(begin, count, &expect_operand, &token))
            return false;
        if (token == '(')
        {
            if (op_top == INFIX_TOKENS - 1)
                return false;
            ops[++op_top] = token;
        }
        else if (token == ')')
        {
            while (op_top >= 0 && ops[op_top] != '(')
                if (!settle(ops, &op_top, values, &value_top))
                    return false;
            if (op_top < 0)
                return false;
            --op_top;
        }
        else if (token != '\0')
        {
            while (op_top >= 0 && ops[op_top] != '(' &&
                   precedence(ops[op_top]) >= precedence(token))
            {
                if (!settle(ops, &op_top, values, &value_top))
                    return false;
            }
            if (op_top == INFIX_TOKENS - 1)
                return false;
            ops[++op_top] = token;
        }
        else
        {
            int value = 0;
            if (!parse_nonnegative(begin, count, &value) || value_top == INFIX_TOKENS - 1)
                return false;
            values[++value_top] = value;
        }
    }
    if (expect_operand)
        return false;
    while (op_top >= 0)
        if (ops[op_top] == '(' || !settle(ops, &op_top, values, &value_top))
            return false;
    if (value_top != 0)
        return false;
    *out = values[0];
    return true;
}
```

#### 复杂度分析

设输入有 $n$ 个记号、$m$ 个字符。每个记号至多进出各自的栈一次，每次结算是常数时间；加上切分记号及解析数字，合法输入的总时间为 $\Theta(m)$。两个栈同时占用的槽数最坏为 $O(n)$，本实现每个栈固定预留 `INFIX_TOKENS` 个槽。

### 中缀表达式转后缀表达式

#### 算法思想

假如现在不想算出 `2`，而是想把刚才的计算步骤写给另一个人，让对方从左到右照着做，不必再判断优先级，我们该怎样写呢？

想想 `settle` 在做什么。结算 `4 - 2` 时，`4` 和 `2` 已经准备好了，我们才发出「做减法」的指令。照这个次序写下来就是 `4 2 -`。把运算符放在两个操作数后面的记法叫作**后缀表达式**。这里的空格也很重要，`4 2` 是两个数，`42` 却是一个数。

现在把 `8 - 3 * ( 4 - 2 )` 从头再读一遍。和刚才一样用运算符栈决定何时做哪一步，只把「压入一个数」改成「写下这个数」，把「结算」改成「写下弹出的运算符」。我们自己不再做算术，也就不需要值栈了。

| 处理完的记号或动作 | 运算符栈（右端为栈顶） | 到这一步为止写下的内容 |
| --- | --- | --- |
| `8 - 3` | `-` | `8 3` |
| `* (` | `-, *, (` | `8 3` |
| `4 - 2` | `-, *, (, -` | `8 3 4 2` |
| `)`，写出内层减号，去掉 `(` | `-, *` | `8 3 4 2 -` |
| 输入结束，弹出乘号 | `-` | `8 3 4 2 - *` |
| 再弹出外层减号 | 空 | `8 3 4 2 - * -` |

括号没有写进结果，运算次序却没有丢。先把 `4 2 -` 看成一个整体，它是乘号的右操作数。再把 `3 4 2 - *` 看成一个整体，它又是最后那个减号的右操作数。

也可以拿多一层括号的 `8 + ( 1 + 2 * ( 3 - 4 ) + 5 ) - 6` 试试。读到 `5` 前面的加号时，先写出乘号，再写出括号内原有的加号，遇到左括号就停，外层加号还不能写。最后得到 `8 1 2 3 4 - * + 5 + + 6 -`，算出的值是 `6`。

> [!NOTE] 接口约定
>
> `infix` 是以 `\0` 结尾的字符串，`out` 是有 `capacity` 个字节的可写缓冲区，两者不得重叠。只有单独成记号的 `(`、`)`、`+`、`-`、`*`、`/` 被视为括号或运算符，其余记号作为操作数原样复制，例如 `total + tax` 转为 `total tax +`。
>
> 表达式为空、记号次序非法、括号不配对，或总记号数（含括号）超过 `INFIX_TOKENS` 时返回 `false`。后缀字符串含结尾 `\0`，必须同时放得进内部缓冲区 `POSTFIX_CAPACITY` 和调用者提供的 `capacity`；否则也返回 `false`。只有确认成功后才复制完整结果，所以**失败时 `out` 不变**。

#### 代码实现

```c
static bool append_token(char *out, size_t capacity, size_t *length, const char *token,
                         size_t count)
{
    size_t needed = (*length == 0 ? 0 : 1) + count + 1;
    if (*length + needed > capacity)
        return false;
    if (*length != 0)
        out[(*length)++] = ' ';
    for (size_t i = 0; i < count; ++i) out[(*length)++] = token[i];
    out[*length] = '\0';
    return true;
}

bool infix_to_postfix(const char *infix, char *out, size_t capacity)
{
    char ops[INFIX_TOKENS];
    char buffer[POSTFIX_CAPACITY];
    int top = -1;
    size_t length = 0;
    const char *cursor = infix;
    const char *begin = NULL;
    size_t count = 0;
    int tokens = 0;
    bool expect_operand = true;
    while (next_token(&cursor, &begin, &count))
    {
        char token = '\0';
        if (++tokens > INFIX_TOKENS || !infix_token(begin, count, &expect_operand, &token))
            return false;
        if (token == '(')
        {
            ops[++top] = token;
        }
        else if (token == ')')
        {
            while (top >= 0 && ops[top] != '(')
            {
                if (!append_token(buffer, POSTFIX_CAPACITY, &length, &ops[top], 1))
                    return false;
                --top;
            }
            if (top < 0)
                return false;
            --top;
        }
        else if (token != '\0')
        {
            while (top >= 0 && ops[top] != '(' && precedence(ops[top]) >= precedence(token))
            {
                if (!append_token(buffer, POSTFIX_CAPACITY, &length, &ops[top], 1))
                    return false;
                --top;
            }
            ops[++top] = token;
        }
        else if (!append_token(buffer, POSTFIX_CAPACITY, &length, begin, count))
        {
            return false;
        }
    }
    if (expect_operand)
        return false;
    while (top >= 0)
    {
        if (ops[top] == '(' || !append_token(buffer, POSTFIX_CAPACITY, &length, &ops[top], 1))
            return false;
        --top;
    }
    if (length + 1 > capacity)
        return false;
    memcpy(out, buffer, length + 1);
    return true;
}
```

#### 复杂度分析

设输入有 $n$ 个记号、$m$ 个字符。每个运算符至多入栈、出栈一次；找记号边界、拷贝操作数和写出后缀串还要逐字符处理。合法输入的时间为 $\Theta(m)$。运算符栈实际占用 $O(n)$ 个槽，内部结果串最多占 $O(m)$ 字节；代码分别预留 `INFIX_TOKENS` 个槽和 `POSTFIX_CAPACITY` 个字节。

### 后缀表达式求值

#### 算法思想

现在换我们来执行刚写下的 `8 3 4 2 - * -`。读到数，暂且收好。读到第一个减号时，该在前面四个数里挑哪两个？

刚才写减号，是因为 `4` 和 `2` 都准备好了。最靠近它、还没有被别的运算用掉的两个值，正是它的左右操作数。我们用一个值栈保存这些值，算完一项就把结果放回原处，供下一步使用。

| 本次读到 | 做的运算 | 处理后的值栈（右端为栈顶） |
| --- | --- | --- |
| `8 3 4 2` | 依次压入 | `8, 3, 4, 2` |
| `-` | 先取 `2`，再取 `4`，算 `4 - 2` | `8, 3, 2` |
| `*` | 先取 `2`，再取 `3`，算 `3 * 2` | `8, 6` |
| `-` | 先取 `6`，再取 `8`，算 `8 - 6` | `2` |

每算完一个子表达式，栈里就有一个值代表整个子表达式。等到读到它外面的运算符，先前的计算过程就不必再管了。这也是后缀求值只用一个栈，不需要比较优先级或处理括号的原因。

再试 `12 3 2 - /`。读完三个数，栈是 `12, 3, 2`。减法留下 `12, 1`，除法算的是 `12 / 1`，留下 `12`。两次都要先弹右操作数，再弹左操作数。

如果写成 `12 3 2 -`，虽然每步都能做，最后却剩下 `12` 和 `1` 两个值，缺了把它们合起来的运算。反过来，`12 /` 在读到除号时就凑不齐两个数。因而既要在运算前检查数够不够，也要在结束时检查是否恰好剩一个值。

> [!NOTE] 接口约定
>
> 输入是以 `\0` 结尾的字符串，记号用空格分隔；`out` 指向可写的 `int`。操作数须是不超过 `INT_MAX` 的非负整数。非法记号、除数为零、运算结果超出 `int` 范围、值栈放不下、操作数不足或结束时剩下的值不恰好一个，均返回 `false`，此时 `*out` 不变。

#### 代码实现

```c
bool postfix_eval(const char *postfix, int *out)
{
    int values[INFIX_TOKENS];
    int top = -1;
    const char *cursor = postfix;
    const char *begin = NULL;
    size_t count = 0;
    while (next_token(&cursor, &begin, &count))
    {
        int value = 0;
        if (count == 1 && is_operator(begin[0]))
        {
            if (top < 1)
                return false;
            int right = values[top--];
            int left = values[top--];
            if (!compute(begin[0], left, right, &value))
                return false;
        }
        else if (!parse_nonnegative(begin, count, &value))
        {
            return false;
        }
        if (top == INFIX_TOKENS - 1)
            return false;
        values[++top] = value;
    }
    if (top != 0)
        return false;
    *out = values[0];
    return true;
}
```

#### 复杂度分析

设输入有 $n$ 个记号、$m$ 个字符。每个记号至多入栈、出栈一次，每次算术是常数时间；加上切分记号及解析数字，合法输入的总时间为 $\Theta(m)$。值栈同时占用的槽数最坏为 $O(n)$，本实现固定预留 `INFIX_TOKENS` 个槽。

## 栈的应用：进制转换

### 十进制转八进制

#### 算法思想

十进制数 `83` 写成八进制是什么样子？八进制里满八进一，所以我们先把 `83` 分成若干组，每组八个。能分十组，余下三个。这就知道个位是 `3`，但还不知道最左边该写什么。

接着把刚才的十组再按八组凑成一大组，余下两组。这两组各有八个，所以 `2` 应当写在八位上。最后的一大组有 $8^2$ 个。把每轮的商当作下一轮的被除数，过程如下。

| 被除数 | 除以 `8` 的商 | 余数代表的数位 | 压入余数后的栈（右端为栈顶） |
| --- | --- | --- | --- |
| `83` | `10` | $8^0$ 位是 `3` | `3` |
| `10` | `1` | $8^1$ 位是 `2` | `3, 2` |
| `1` | `0` | $8^2$ 位是 `1` | `3, 2, 1` |

商变成零，说明更高位没有数字了。余数从低位到高位产生，写数却要从高位写起。依次弹栈，得到 `123`。代回去检验，$1\times8^2+2\times8+3=83$。

把 `8` 换成基数 $b$ 也一样。每一步都有 $x=bq+r$，其中 $0\le r<b$。余数 $r$ 正好是一位数字，商 $q$ 则是去掉最低位以后剩下的数。代码把余数先换成对应的字符再压栈，例如十六进制的余数 `10` 对应 `A`。

若一开始就是 `0`，在循环开头检查「还有没有非零的数」就会一轮也不做，写出空串。因此我们先取一次余数，再检查商。这样 `0` 也有一个个位，写出来是 `"0"`。

> [!NOTE] 接口约定
>
> `format_unsigned` 接收无符号整数、基数和调用者提供的可写缓冲区。支持基数 2～16，数字 10～15 写作 `A`～`F`。`capacity` 按字节计，包含结尾的 `\0`；非法基数或缓冲区太小返回 `false`，不改写缓冲区。转换与打印分开，调用者可以自行决定怎样使用字符串。

#### 代码实现

```c
#include <limits.h>
#include <stddef.h>

bool format_unsigned(unsigned int value, unsigned int base, char *out, size_t capacity)
{
    if (base < 2 || base > 16)
        return false;
    static const char digits[] = "0123456789ABCDEF";
    char stack[sizeof(value) * CHAR_BIT];
    size_t length = 0;
    do
    {
        stack[length++] = digits[value % base];
        value /= base;
    } while (value != 0);

    if (capacity <= length)
        return false;
    while (length > 0) *out++ = stack[--length];
    *out = '\0';
    return true;
}
```

#### 复杂度分析

设结果有 $k$ 位。每位对应一次取余和一次输出，时间为 $\Theta(k)$。栈实际使用 $k$ 个槽；实现为最坏情况（二进制）预留了 `unsigned int` 的位数个槽，在固定位宽机器上是常量大小。

## 函数调用与递归

进制转换时，栈里存的是还没写出的数位。函数调用时，我们也得暂存一些东西。例如，`parse` 调用 `read` 读完一个记号后，还要回到 `parse` 判断这个记号是什么。要是只记得该回哪个函数，却忘了从哪一句接着做，仍然接不上原来的工作。

一次调用用来保存返回位置、需要保留的局部变量等信息的空间，叫作**栈帧**。最后开始的调用先返回，它的栈帧也最先不再需要。函数调用自己时，这个次序并没有改变。

### 阶乘与斐波那契数列的递归和迭代

#### 算法思想

我们知道 $4!=4\times3\times2\times1$。把后面三个因子合起来，就得到 $4!=4\times3!$。这样，求一个数的阶乘，可以先求小一号的阶乘，再把结果乘回来。像这样，函数直接或间接地调用自己来解决同类问题，叫作**递归**。

要让这个过程停下来，得有不再调用自己的情形，称为**递归出口**。这里规定 $0!=1$，而 $1!$ 也等于 $1$，所以遇到 `0` 或 `1` 都可以直接返回 `1`。只写出口还不够，每次递归还得向它靠近。这里每次都把大于 `1` 的参数减一，不会越走越远。

我们用 `factorial(4)` 表示求 $4!$ 的任务，先在纸上按普通递归来做。每当下一层返回，先想清楚是哪一层收到了结果。表中右边是栈顶，已经返回的调用就从表里去掉。

| 刚做完的事 | 还没返回的调用，用参数表示 | 下一步做什么 |
| --- | --- | --- |
| 开始求 $4!$ | `4` | 要乘 `4`，先去求 $3!$ |
| 开始求 $3!$ | `4, 3` | 要乘 `3`，先去求 $2!$ |
| 开始求 $2!$ | `4, 3, 2` | 要乘 `2`，先去求 $1!$ |
| 开始求 $1!$ | `4, 3, 2, 1` | 到了出口，直接返回 `1` |
| $1!$ 返回 `1` | `4, 3, 2` | 参数为 `2` 的那层算 `2 × 1` |
| $2!$ 返回 `2` | `4, 3` | 参数为 `3` 的那层算 `3 × 2` |
| $3!$ 返回 `6` | `4` | 最外层算 `4 × 6` |
| $4!$ 返回 `24` | 空 | 调用者得到 `24` |

为什么到了 `1`，我们还记得先乘 `2`、再乘 `3`、最后乘 `4`？因为这四次调用虽然执行同一段程序，却各有自己的参数和进度。最里面一层的 `n` 变成了 `1`，并没有把外面三层的 `n` 一起改掉。

#### 把乘法提前做

如果想自己模拟刚才的过程，可以把等待参与乘法的 `4, 3, 2` 依次压栈，等到出口再弹出来乘。不过，阶乘还有另一种算法。我们既然已经知道这三个因子，能不能边往下走边乘，省得回来时再逐个找它们？

我们添一个累积量 `acc`，表示已经乘好的部分。最初什么都没乘，它是 `1`。接下来只要保证 **`acc` 乘以还没算的 `n!`，始终等于原来要算的阶乘**。

| 状态 `(n, acc)` | 已经乘好的部分 | 还要算的部分 | 两部分合起来 |
| --- | --- | --- | --- |
| `(4, 1)` | `1` | $4!$ | $1\times4!$ |
| `(3, 4)` | `4` | $3!$ | $4\times3!$ |
| `(2, 12)` | `4 × 3` | $2!$ | $12\times2!$ |
| `(1, 24)` | `4 × 3 × 2` | $1!$ | $24\times1!$ |

每走一行，我们把因子 `n` 从右边的阶乘里拿出来，乘到左边的 `acc` 里。因为 $n!=n(n-1)!$，两部分的积没有改变。到 `n = 1` 时，剩下的因子是 `1`，所以 `acc` 已经是答案。若起初 `n = 0`，初值 `1` 也正是答案。

如果每步把新参数交给下一次递归调用，并将那次调用的结果原样返回，这种递归就叫作**尾递归**。普通写法中，下一层返回后还要乘一次 `n`，所以并不是尾递归。判断的关键是返回以后还有没有事要做，而不是递归调用写在第几行。

现在上一层的参数和进度已经用不着了。我们可以把「用新参数调用自己」换成「改好两个变量，再做一轮循环」。下面的 `factorial` 就这样做，累积量叫 `product`。C11 不保证编译器会把尾递归优化成循环，所以要保证调用深度不随 $n$ 增长，可以直接写循环。

#### 斐波那契数列为什么只用留下两项

再来求斐波那契数列的第 $n$ 项。前两项是 $F_0=0,F_1=1$，从下标 $2$ 起，每一项都是前两项之和：

$$F_n=F_{n-1}+F_{n-2}.$$

照定义递归求 $F_5$，得先后求 $F_4$ 和 $F_3$。可是求 $F_4$ 时，我们刚刚就求过一次 $F_3$。如果每次调用只把自己的结果交给上一层，求完 $F_4$，手里就只剩 $F_4$ 的值，不得不把 $F_3$ 再求一遍。两条分支里还会反复求 $F_2$。

这回不能像阶乘那样直接把尾调用改成循环。求完第一项还得记住它，等第二项算完才能相加。我们换个方向，从已经知道的 $F_0,F_1$ 出发，往后推算。

| 做完哪一步 | `previous` | `current` | 下一步要用的两项 |
| --- | --- | --- | --- |
| 初始化 | `0` | `1` | $F_0,F_1$ |
| 算出 $F_2$ | `1` | `1` | $F_1,F_2$ |
| 算出 $F_3$ | `1` | `2` | $F_2,F_3$ |
| 算出 $F_4$ | `2` | `3` | $F_3,F_4$ |
| 算出 $F_5$ | `3` | `5` | 已到目标，返回 `5` |

从 `(2, 3)` 变成 `(3, 5)` 时，先用旧的 `2` 和 `3` 算出 `next = 5`，然后才把 `previous` 改成 `3`。若先改 `previous`，就会把 `3` 加两次。算出新项以后，更早的 `2` 就再也用不上了，因为下一轮只要最近两项。

目标是 $F_0$ 时直接取 `previous`。其余情形从 `current` 已经是 $F_1$ 开始，每算出一项就让 `n` 减一，直到 `n = 1`。这样求 $F_5$ 只做四次加法。多算一项再返回前一项看似也行，但在整数范围的边界上，$F_n$ 可能还放得下，$F_{n+1}$ 却已经溢出了。

#### 怎样在计算之前判断结果能否放下

设无符号整数能表示的最大值是 $M$。阶乘循环里 `n` 大于 `1`，要使 `product` 乘 `n` 不超过 $M$，`product` 至多能取 $\lfloor M/n\rfloor$。同理，已经有了 `current`，还能加的量最多是 $M-\text{current}$。这就是代码中一处用除法、另一处用减法来检查的原因。若等乘完或加完才检查，无符号运算的结果可能已经绕回小数值了。

> [!NOTE] 接口约定
>
> 下面两个函数的输入为非负整数，输出指针指向可写的 `unsigned long long`。若数学结果超出该类型范围就返回 `false`，不修改输出；在做乘法或加法 **之前** 检查界限。

#### 代码实现

```c
bool factorial(unsigned int n, unsigned long long *out)
{
    unsigned long long product = 1;
    while (n > 1)
    {
        if (product > ULLONG_MAX / n)
            return false;
        product *= n--;
    }
    *out = product;
    return true;
}

bool fibonacci(unsigned int n, unsigned long long *out)
{
    unsigned long long previous = 0;
    unsigned long long current = 1;
    if (n == 0)
    {
        *out = previous;
        return true;
    }
    while (n > 1)
    {
        if (previous > ULLONG_MAX - current)
            return false;
        unsigned long long next = previous + current;
        previous = current;
        current = next;
        --n;
    }
    *out = current;
    return true;
}
```

#### 复杂度分析

在一次机器整数运算耗时为常数的模型下，两种循环每轮只缩小一次剩余规模，至多做 $O(n)$ 次工作。它们始终只保存几个整数，辅助空间都是 $O(1)$。若遇到溢出，循环会提前结束。

普通递归求 $4!$，总共调用四次，最深也有四层。一般地，总调用数和最深层数都随 $n$ 线性增长，时间和调用栈空间均为 $O(n)$。

朴素递归求斐波那契数则不同。把求 $F_n$ 的总调用次数记为 $T(n)$，连直接返回的调用也算一次，那么 $T(0)=T(1)=1$，其余各项满足

$$T(n)=1+T(n-1)+T(n-2).$$

从小到大算到 $T(5)$，依次是 $1,1,3,5,9,15$。由于 $T(n-1)\ge T(n-2)$，下标每增加二，调用次数至少翻一倍；而每层每次调用至多再发起两次调用，层数又不超过 $n+1$，总次数至多也是指数级。因此朴素递归耗时按指数增长。

这十五次调用却没有同时占着十五个栈帧。求 $F_5$ 时，一条最深的路径是 $F_5\to F_4\to F_3\to F_2\to F_1$，同时只有五层。等第一条分支返回，第二条分支就能重用它腾出的空间。因此栈空间仍为 $O(n)$。用显式栈照搬递归过程能记录进度，却不能消除重复计算；从小到大逐项求值才省掉了这部分工作。

### 汉诺塔问题

#### 算法思想

有三根柱子 `A, B, C`。起初 `A` 上叠着三个大小不同的盘子，从上到下编号为 `1, 2, 3`，`1` 号最小。现在要把整叠盘子移到 `C`，途中可以借用 `B`。每次只能取一根柱子最上面的一个盘子，放到另一根柱子的顶端，任何时候都不能把大盘压在小盘上。

每根柱子都像一个栈。我们先不猜第一步该拿哪个盘子，想想要把最大的 `3` 号从 `A` 移到 `C`，那一刻另外两个盘子应该在哪里。

它们不能还在 `A`，否则拿不到 `3` 号；也不能在 `C`，否则 `3` 号放不下。只剩 `B`，并且只能是 `1` 号叠在 `2` 号上面。于是我们得先把上面两个盘子从 `A` 搬到 `B`。等 `3` 号到了 `C`，再把这两个盘子从 `B` 搬到 `C`。

两个小任务和原来的任务一模一样，只是少了一个盘子，三根柱子的分工也变了。我们把起点叫 `from`，终点叫 `to`，临时借用的柱子叫 `via`。按这个顺序读函数的三个柱名，就能看出两次递归调用为什么要交换参数。

| 要完成的事 | 起点 | 终点 | 借用哪根柱子 |
| --- | --- | --- | --- |
| 原任务：搬三个盘子 | `A` | `C` | `B` |
| 先搬上面两个 | `A` | `B` | `C` |
| 单独移动 `3` 号 | `A` | `C` | 不需要 |
| 再搬上面两个 | `B` | `C` | `A` |

第一项小任务要把 `2` 号放到 `B`，所以先把 `1` 号放在 `C`，移完 `2` 号再把 `1` 号接到它上面。这就解释了为什么整叠明明要去 `C`，第一步却也可以先把小盘放到 `C`：等轮到 `3` 号时，`C` 已经又空出来了。

下面把每一步都展开。每根柱子从左往右写成从底到顶，最右边的盘子才能取走。

| 步骤 | 本次移动 | 移动后的 `A` | 移动后的 `B` | 移动后的 `C` |
| --- | --- | --- | --- | --- |
| 初始 | — | `3, 2, 1` | 空 | 空 |
| `1` | `1` 号从 `A` 到 `C` | `3, 2` | 空 | `1` |
| `2` | `2` 号从 `A` 到 `B` | `3` | `2` | `1` |
| `3` | `1` 号从 `C` 到 `B` | `3` | `2, 1` | 空 |
| `4` | `3` 号从 `A` 到 `C` | 空 | `2, 1` | `3` |
| `5` | `1` 号从 `B` 到 `A` | `1` | `2` | `3` |
| `6` | `2` 号从 `B` 到 `C` | `1` | 空 | `3, 2` |
| `7` | `1` 号从 `A` 到 `C` | 空 | 空 | `3, 2, 1` |

从第 `3` 步回到第 `4` 步时，负责搬两个盘子的调用已经返回。外层调用还记着自己的终点是 `C`，也记着接下来该移动 `3` 号，然后才能发起第二次调用。这里正需要调用栈替我们保存尚未完成的工作。

一般地，搬 $n$ 个盘子时，先借 `to` 把上面 $n-1$ 个从 `from` 搬到 `via`，再把第 $n$ 个从 `from` 搬到 `to`，最后借 `from` 把剩下的 $n-1$ 个从 `via` 搬到 `to`。更大的盘子即使留在柱底，也不会妨碍小盘落到它上面。因而只要能合法地搬好 $n-1$ 个盘子，这三步就能合法地搬好 $n$ 个。每次规模减一，到 $n=0$ 时什么也不用做，递归就有了出口。

#### 动笔记录之前要留多少位置

记这套搬法的移动次数为 $M(n)$。搬零个盘子不移动，搬 $n$ 个要做两遍规模为 $n-1$ 的搬运，中间还要单独移动一次最大的盘子，所以

$$M(0)=0,\qquad M(n)=2M(n-1)+1\quad(n\ge1).$$

从零个盘子算起，次数依次是 $0,1,3,7$。给每一项都加一，就得到 $1,2,4,8$。这是因为 $M(n)+1=2(M(n-1)+1)$，每次恰好翻倍，所以 $M(n)=2^n-1$。

代码先照这个递推式算需要多少格，确定放得下，才开始写。假如只有六格，两个盘子已经要三格，下一轮翻倍得六格，还差中间那一步。若边搬边写，直到第七步才发现位置不够，前六格已经改掉了。

计算所需格数时，若 `required` 已大于 `capacity / 2`，连翻倍都放不下，就不用真的去乘二。这也避免了格数过大时乘法溢出。否则翻倍再加一后，还要检查刚才六格的例子里出现的那一格之差。

> [!NOTE] 接口约定
>
> 盘子数 `n` 须非负。`moves` 至少要有 $2^n-1$ 个单元；容量不足时返回 `false`，**此时 `moves` 与 `*count` 都不变**。成功时 `*count` 等于 $2^n-1$，记录按执行先后排列，`disk` 为盘子编号（$1$ 最小）。

#### 代码实现

```c
typedef struct
{
    int disk;
    char from;
    char to;
} HanoiMove;

static void hanoi_record(int n, char from, char to, char via, HanoiMove *moves, size_t *count)
{
    if (n == 0)
        return;
    hanoi_record(n - 1, from, via, to, moves, count);
    moves[(*count)++] = (HanoiMove){.disk = n, .from = from, .to = to};
    hanoi_record(n - 1, via, to, from, moves, count);
}

bool hanoi(int n, char from, char to, char via, HanoiMove *moves, size_t capacity, size_t *count)
{
    size_t required = 0;
    for (int i = 0; i < n; ++i)
    {
        if (required > capacity / 2)
            return false;
        required = required * 2 + 1;
    }
    if (required > capacity)
        return false;
    *count = 0;
    hanoi_record(n, from, to, via, moves, count);
    return true;
}
```

#### 复杂度分析

记录三个盘子时，表里有七次移动，对应七次盘子数大于零的调用。每次这样的调用又发起两次调用，把遇到零个盘子就返回的调用也算上，总调用数是 $1+2\times7=15$。一般地，成功记录时一共调用 `hanoi_record` $1+2(2^n-1)$ 次。每次除递归外只做常数工作，加上事先计算容量的 $O(n)$ 时间，总时间为 $\Theta(2^n)$。仅把 $2^n-1$ 条记录写出来，就已经需要这么多时间。

栈最深时，盘子数依次是 $n,n-1,\ldots,1,0$。有 $n$ 层要移动盘子的调用，再加一层立即返回的调用。第二次递归在第一次返回之后才开始，不会把两支的深度相加。所以调用栈只用 $O(n)$ 辅助空间。若连调用者用来保存移动序列的数组也算进去，输出本身还要 $\Theta(2^n)$ 个位置。

回到开头的参赛表和号码牌。交表和排队的顺序都是 `4, 7, 9`，我们取表时要先见到 `9`，发牌时却要先见到 `4`。计算表达式时，最先要做的可能是刚刚读到的内层运算；记录汉诺塔的移动时，最先要接着做的也是最近一次暂停的任务。选用栈还是队列，可以先在纸上写出这些还没办完的事，看看下一件要办的是哪一件。
