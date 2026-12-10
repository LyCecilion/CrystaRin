---
title: 从零开始的数据结构 Chapter 2 · 线性表
published: 2026-12-09
updated: 2026-12-09
description: 同一串数据，为什么用数组和链表存放，查找和插删的代价会不同？从「怎样找到位置」和「找到之后要做多少工作」两个问题出发，用 C 实现顺序表、单链表与循环链表。
tags:
  - 数据结构
  - 线性表
  - 顺序表
  - 链表
  - C 语言
category: 数据结构
---

> [!NOTE]
> 该文章由 GPT 6.2 Sol 和 SWE 2.1 共同完成，基于西安电子科技大学的人工智能专业于「数据结构」课程使用的原始讲义，修正了讲义中的错误、统一了讲义中的记号、规范了讲义中的代码，并改写了一份易于理解的版本。零音完成了该文章的审核并修改了部分措辞。

<!-- markdownlint-disable MD024 -->

给定一串数据，我们常常不只想知道「有哪些值」，还要知道「谁排在谁前面」。成绩录入表里，同一个分数可以出现两次；删掉第二次出现的分数，并不会删掉第一次。这样的操作依赖的是元素所在的 **位置**，而不只是元素的值。

同一个次序可以有不同的存法。可以把元素在内存中挨着摆放，也可以把元素分开存放，再为每个元素记下它后面是谁。本章先约定怎样描述线性表，再分别考察这两种存法。比较操作代价时，始终问两个问题：**怎样找到要操作的位置？找到之后要做多少工作？**

## 逻辑结构／顺序与存放位置无关

**线性表** 是由同一类型的元素组成的有限序列，记作 $L=(a_1,a_2,\ldots,a_n)$，$n$ 称为 **表长**。例如，在 $(4,4,7)$ 中，第一个 $4$ 的直接后继是第二个 $4$；第二个 $4$ 的直接后继是 $7$。两个 $4$ 虽然值相等，仍是两个不同的元素实例。

| 看的是哪一层 | 要回答的问题 | 以 $(4,4,7)$ 为例 |
| --- | --- | --- |
| 逻辑结构 | 元素之间怎样排序？ | 第二个 $4$ 紧跟在第一个 $4$ 后面。 |
| 存储结构 | 元素和关系怎样存入内存？ | 可以挨着存三个值，也可以用链接把三个结点接起来。 |

用二元组 $(D,R)$ 描述时，$D$ 是表中各元素实例的集合，$R$ 记录 **直接后继关系**：$R=\{\langle a_i,a_{i+1}\rangle\mid 1\le i<n\}$。这个关系只记录相邻两项。对非空表，首元素没有直接前驱，尾元素没有直接后继；不处在首尾的位置各有一个直接前驱和一个直接后继。若表只有一项，它既是首元素也是尾元素，因而两者都没有。若 $n=0$，则称为 **空表**，$D$ 和 $R$ 都为空。

### 位序、下标、结点

**位序** 是元素在逻辑顺序中的编号，从 $1$ 开始；本章 C 接口的 **下标** 从 $0$ 开始。对于 $(4,4,7)$，$7$ 的位序是 $3$、下标是 `2`；一般地，$a_i$ 的下标为 `i - 1`。无论底层怎样存放，按下标访问都指访问逻辑顺序中的这一项。**结点** 则是链式结构中的存储单元，里面有数据和链接。两个结点都可以存 `4`，但因为它们是不同的存储单元，结点地址不同。后面按值查找和按结点操作时，会用到这个区别。

示例用 `int` 存储数据，也用它表示表长。除特别说明外，传入的表和输出对象须有效；输出对象不得与表的存储重叠。各节另行约定可以传入 `NULL` 的情形、修改失败时的状态以及结点的释放责任。

## 顺序表／用地址计算定位

如果经常需要读「第几项」，最直接的存法是把元素按逻辑顺序摆进连续的内存单元。这种实现称为 **顺序表**。例如，每个元素占 $4$ 字节、首项从地址 $100$ 开始时，第三项就从 $108$ 开始，不必先访问前两项。一般地，若每项占 $c$ 字节，则

$$
\operatorname{Loc}(a_i)=\operatorname{Loc}(a_1)+(i-1)c.
$$

按给定下标直接算出位置、在 $O(1)$ 时间内取值，称为 **随机存取**。反过来，如果只知道值是 `7`，地址公式并不能告诉我们它排第几。无序时可以从表首逐项比较；如果有序，则可以利用排序关系做折半查找，每次根据中间项的值排除一侧。

### 维护有效区间

下面的实现把定长数组直接放在 `SeqList` 结构体里。数组的 **容量** 是能放多少项，表的 **长度** 是当前有多少有效项。例如，若 `length` 是 `3`，只有下标 `0`、`1`、`2` 有效，即使 `data[3]` 中碰巧有旧值，它也不是表的元素。初始化只需把有效区间缩成空区间；建表则把输入依次复制到数组开头，再记录新长度。

取值只访问给定下标；按值查找则从表首向后比较。例如，在 `[4, 4, 7]` 中查找 `4`，第一次比较就成功，返回的是 `0`，不是 `1`。

### 插入、删除

插入不是覆盖旧项，而是选一个 **间隙**，让它右侧的元素腾出一个位置。向 `[A, B, C, D]` 的下标 `1` 插入 `X` 时，新槽位在下标 `4`，但 `X` 应写在 `1`。

如果从前向后搬，第一步把 `B` 从下标 `1` 复制到 `2`，旧的 `C` 就被覆盖了；第二步再从下标 `2` 取值，读到的已经是 `B`。正确做法是先把 `D` 搬到 `4`，腾出 `3`；再把 `C` 搬到 `3`，腾出 `2`；最后把 `B` 搬到 `2`，才能把 `X` 写到 `1`。

![顺序表下标 1 插入 X：从 D 开始向右搬移后缀](./data-structure-02-linear-list/array-insert.png)

删除的空位在另一侧。例如，从 `[A, B, C, D]` 删除下标 `1` 后，先把 `C` 搬到 `1`，再把 `D` 搬到 `2`。这次每一步都从右边取值，因此应该 **从前向后** 搬。原下标 `3` 退出有效区间，不必擦除其中的旧值。

> [!NOTE] 接口约定
>
> `length` 记录有效元素的个数。例如，`length == 3` 时，有效下标是 `0`、`1`、`2`。一般地，有效区间是 `data[0..length)`，右括号表示不包含 `length`。表非空时，最后一个有效下标是 `length - 1`；空表的 `length` 为 `0`，没有有效下标。表的长度始终满足 `0 <= length <= SEQ_CAPACITY`。
>
> | 接口 | 参数与结果 |
> | --- | --- |
> | `seq_init`、`seq_length` | 初始化调用者提供的表，不清零数组；查询长度时直接返回有效项数。 |
> | `seq_build` | 从不与表重叠的输入数组复制 `count` 项。`count` 为 `0` 时输入可为 `NULL`，合法正数时输入须有相应数量的可读项。`count` 超出 `[0, SEQ_CAPACITY]` 时失败。 |
> | `seq_get`、`seq_delete_at` | 选择已有元素，要求 `0 <= index < length`。取值成功才写输出。 |
> | `seq_find_first` | 返回第一次匹配的下标；未找到时返回 `-1`。 |
> | `seq_insert_at` | 选择间隙，要求 `0 <= index <= length` 且表未满。空表只有下标 `0` 这一处间隙，非空表还可以选尾后间隙 `length`。 |
>
> 凡返回 `false`，都不改变表或输出值。建表函数只复制现成的值；若数据来自输入流，由调用者处理结束条件和读取错误。

#### 代码实现

```c
#include <stdbool.h>
#include <stdlib.h>

#define SEQ_CAPACITY 1024

typedef struct
{
    int data[SEQ_CAPACITY];
    int length;
} SeqList;

void seq_init(SeqList *list)
{
    list->length = 0;
}

bool seq_build(SeqList *list, const int *values, int count)
{
    if (count < 0 || count > SEQ_CAPACITY)
    {
        return false;
    }
    for (int i = 0; i < count; ++i)
    {
        list->data[i] = values[i];
    }
    list->length = count;
    return true;
}

int seq_length(const SeqList *list)
{
    return list->length;
}

bool seq_get(const SeqList *list, int index, int *value)
{
    if (index < 0 || index >= list->length)
    {
        return false;
    }
    *value = list->data[index];
    return true;
}

int seq_find_first(const SeqList *list, int value)
{
    for (int i = 0; i < list->length; ++i)
    {
        if (list->data[i] == value)
        {
            return i;
        }
    }
    return -1;
}

bool seq_insert_at(SeqList *list, int index, int value)
{
    if (index < 0 || index > list->length || list->length == SEQ_CAPACITY)
    {
        return false;
    }
    for (int i = list->length; i > index; --i)
    {
        list->data[i] = list->data[i - 1];
    }
    list->data[index] = value;
    ++list->length;
    return true;
}

bool seq_delete_at(SeqList *list, int index)
{
    if (index < 0 || index >= list->length)
    {
        return false;
    }
    --list->length;
    for (int i = index; i < list->length; ++i)
    {
        list->data[i] = list->data[i + 1];
    }
    return true;
}
```

#### 复杂度分析

建表复制 $n$ 项，耗时 $O(n)$。求长和按下标取值（含检查）耗时 $O(1)$，按值查找在只剩最后一项匹配或没有匹配时扫描全表，最坏 $O(n)$。

长度为 $n$ 时，插入移动 $n-\text{index}$ 项，删除移动 $n-1-\text{index}$ 项。若各个合法位置等可能，插入的移动次数从 $n$ 到 $0$，平均为 $n/2$；非空表删除的移动次数从 $n-1$ 到 $0$，平均为 $(n-1)/2$。**定位本身是常数时间，可能花线性时间的是搬移。** 未满时尾插不搬移，耗时 $O(1)$。

固定容量过大时会有闲置槽位，过小时则不能继续插入。动态数组可以换用更大的一段连续空间，但触发扩容的那一次追加还要算上复制旧元素的成本。

### 顺序表循环左移 k 位

#### 算法思想

循环左移时，先把 $k$ 按表长取余，得到实际位移 `shift`。接下来要把开头的 `shift` 项移到末尾，两段各自仍要保持原序。可以用三次逆置做到：先把整个区间逆置，让两段交换位置，再分别逆置前 `length - shift` 项和后 `shift` 项，把两段各自的顺序翻回来。以 `[1, 2, 3, 4, 5]`、`k = 2` 为例：整体逆置得 `[5, 4, 3, 2, 1]`；逆置前 $3$ 项得 `[3, 4, 5, 2, 1]`；逆置后 $2$ 项得 `[3, 4, 5, 1, 2]`。区间逆置只交换两端，不需要另开数组。

> [!NOTE] 接口约定
>
> `k` 须非负，可以大于表长，函数内部按 `k % length` 归一。空表以及归一后位移为 $0$ 时表不变。表长不变，元素只做搬移。

#### 代码实现

```c
static void seq_reverse_range(SeqList *list, int from, int to)
{
    while (from < to)
    {
        int value = list->data[from];
        list->data[from++] = list->data[to];
        list->data[to--] = value;
    }
}

void seq_rotate_left(SeqList *list, int k)
{
    if (list->length == 0)
    {
        return;
    }
    int shift = k % list->length;
    if (shift == 0)
    {
        return;
    }
    seq_reverse_range(list, 0, list->length - 1);
    seq_reverse_range(list, 0, list->length - shift - 1);
    seq_reverse_range(list, list->length - shift, list->length - 1);
}
```

#### 复杂度分析

三趟区间逆置各扫过一段，总时间 $O(n)$，辅助空间 $O(1)$。

## 单链表／用链接表达顺序

顺序表插入时不能把后缀留在原地，因为地址位置本身就决定了次序。如果希望让已有元素留在原处，只改「谁接在谁后面」，可以把数据分别放入结点，再通过链接表达顺序。单链表的每个结点有一个 `next`，指向它的下一个结点；结点无须连续存放，普通线性链的最后一个 `next` 为 `NULL`。

### 头指针、头结点

要访问一条单链表，得先知道从哪个结点出发。先看不设头结点的写法：用一个指针变量 `first` 保存首数据结点的地址，这个变量叫 **头指针**。例如，表中依次存着 `4` 和 `7`，就画成 `first → 4 → 7 → NULL`。第一支箭头来自表外的变量 `first`，后两支才来自结点里的 `next`。

要把 `5` 插在 `4` 和 `7` 之间，先让新结点指向 `7`，再把 `4` 的 `next` 改成指向 `5`。但要把 `2` 插在 `4` 前面，虽然也能先让新结点指向 `4`，却没有前一个结点的 `next` 可改；这次要改的是 `first`。空表时 `first` 为 `NULL`，插入第一项也要改它。

在首数据结点前放一个不携带有效数据的 **头结点**（`sentinel`），就能让首数据结点也有一个物理前驱。现在两种插入都能写成：「让新结点接上前驱原来的后继，再让前驱指向新结点」。插在表首时，前驱只不过恰好是 `sentinel`。这个辅助结点不属于逻辑序列，不计入表长。首数据结点也称为 **开始结点**，不要与头结点混淆。

![无头结点时 first 直接指向 4；有头结点时，头指针先指向 sentinel，再沿 next 到 4。两行分别高亮了在 4 前插入时要改的链接。](./data-structure-02-linear-list/sentinel-insert.png)

两行都表示同一张表 `[4, 7]`。在 `4` 前插入 `2` 时，上图要改表外的 `first`，下图要改 `sentinel->next`，头指针仍指向 `sentinel`。空表时也是这个区别：没有头结点就让 `first` 为 `NULL`，有头结点则让 `sentinel->next` 为 `NULL`。

### 建表、清理

#### 算法思想

给定输入 `[4, 7, 9]`，每读一项就可以组织进链里。把新项放在表首，不用去找尾部；若要保留输入顺序，就把新项放在表尾。为免每次都从头找尾，建表时用一个 **尾指针** `tail` 记住当前的尾结点：接上新结点后，让 `tail` 指向它，下次就知道从哪里接。

| 方法 | 每读一项怎样接链？ | 依次读入 `4`、`7`、`9` 后的链 |
| --- | --- | --- |
| 头插 | 新结点指向原来的首项，新结点成为首项 | `4`；`7 → 4`；`9 → 7 → 4` |
| 尾插 | 当前尾结点接上新结点，尾指针移到新结点 | `4`；`4 → 7`；`4 → 7 → 9` |

但刚开始建表时，还没有尾结点。如果不设头结点，第一项需要写入 `first`，从第二项起才有 `tail->next` 可写。下面的实现先让 `tail` 指向一个临时头结点，这样从第一项起就可以统一写 `tail->next`。建完后只交付数据链，不交付临时头结点。

清理时不能先释放当前结点再读取它的 `next`。先保存后继，再释放当前结点，就能沿链逐个回收。

> [!NOTE] 接口约定与所有权
>
> 调用者提供首链接，且建表前该链接必须为空。例如，无头结点时声明 `ListNode *first = NULL;`，传 `&first`；有头结点时声明 `ListNode sentinel = {0};`，传 `&sentinel.next`。`count == 0` 时 `values` 可以为 `NULL`；`count > 0` 时须提供 `count` 个可读的值。
>
> 建表成功后，首链接拥有所有新分配的数据结点。`count` 为负或分配失败时返回 `false`；已申请的部分全部回收，输出链接保持不变。`list_clear` 释放所传链接拥有的整条无环链，并将链接置空，但不释放链接所在的对象（如头结点）。此前借用的数据结点指针不能再用来访问这些已释放的结点。

#### 代码实现

```c
typedef struct ListNode
{
    int value;
    struct ListNode *next;
} ListNode;

static ListNode *list_node_create(int value, ListNode *next)
{
    ListNode *node = malloc(sizeof *node);
    if (node != NULL)
    {
        *node = (ListNode){.value = value, .next = next};
    }
    return node;
}

void list_clear(ListNode **first)
{
    ListNode *node = *first;
    while (node != NULL)
    {
        ListNode *next = node->next;
        free(node);
        node = next;
    }
    *first = NULL;
}

bool list_build_front(ListNode **first, const int *values, int count)
{
    if (count < 0)
    {
        return false;
    }
    ListNode *head = NULL;
    for (int i = 0; i < count; ++i)
    {
        ListNode *node = list_node_create(values[i], head);
        if (node == NULL)
        {
            list_clear(&head);
            return false;
        }
        head = node;
    }
    *first = head;
    return true;
}

bool list_build_back(ListNode **first, const int *values, int count)
{
    if (count < 0)
    {
        return false;
    }
    ListNode sentinel = {0};
    ListNode *tail = &sentinel;
    for (int i = 0; i < count; ++i)
    {
        tail->next = list_node_create(values[i], NULL);
        if (tail->next == NULL)
        {
            list_clear(&sentinel.next);
            return false;
        }
        tail = tail->next;
    }
    *first = sentinel.next;
    return true;
}
```

#### 复杂度分析

两种方法每读一个值都只接一次链，建表耗时 $O(n)$；不计新建的数据结点，只用 $O(1)$ 辅助空间。清理逐项释放，耗时 $O(n)$。

### 单链表就地逆置

#### 算法思想

逆置不用搬动结点，也不用新建结点。每轮只做一件事：**从待处理链的表首取一个结点，接到已反转链的表首。** `node` 指向待处理链的第一项，`reversed` 指向已反转链的第一项。刚开始，所有结点都还没处理，所以 `node` 指向首数据结点，`reversed` 为 `NULL`。

以 `1 → 2 → 3 → NULL` 为例：

| 这一轮的动作 | 已反转的链（从 `reversed` 进入） | 待处理的链（从 `node` 进入） |
| --- | --- | --- |
| 尚未处理 | 空 | `1 → 2 → 3 → NULL` |
| 把 `1` 接到已反转链的表首 | `1 → NULL` | `2 → 3 → NULL` |
| 把 `2` 接到 `1` 前面 | `2 → 1 → NULL` | `3 → NULL` |
| 把 `3` 接到 `2` 前面 | `3 → 2 → 1 → NULL` | 空 |

先看第一轮：要让 `1` 成为已反转链的首项，就得把它的 `next` 改成 `NULL`。但原来正是靠这条链接找到 `2`，直接改会丢掉待处理链的入口。所以 **先用临时变量 `next` 记住 `2`**，再把 `1` 接到已反转链的表首，让 `reversed` 指向 `1`；最后让 `node` 指向刚记下的 `2`。后面每轮都按同样的顺序做。

当 `node` 变成 `NULL`，把 `sentinel->next` 改为指向 `reversed`。头结点仍在原处，只是现在沿它的 `next` 会先到 `3`。这和头插法建表得到逆序的道理相同：越晚处理的结点，越靠近表首。

> [!NOTE] 接口约定
>
> 输入为带头结点的无环单链表。只改链接，不分配、不释放、不改数据；结点地址不变，借用指针仍指向原结点。空表与单结点表不需要特判。若改写成无头结点版，从头指针指向的首项开始，最后将新表首写回头指针。

#### 代码实现

```c
void list_reverse(ListNode *sentinel)
{
    ListNode *reversed = NULL;
    ListNode *node = sentinel->next;
    while (node != NULL)
    {
        ListNode *next = node->next;
        node->next = reversed;
        reversed = node;
        node = next;
    }
    sentinel->next = reversed;
}
```

#### 复杂度分析

每个结点恰好改一次链接，时间 $O(n)$，辅助空间 $O(1)$。

### 查找、插入、删除

#### 算法思想

顺序表能用下标算地址。单链表不能这样定位：从头结点出发，要沿 `next` 一个个走。按下标定位时，走到目标的 **前驱** 就够了：它的 `next` 给出目标。按结点地址定位前驱时，同样逐个检查 `prev->next` 是否指向目标。按值查找则读取沿途结点的值；例如 `4 → 4 → 7` 中，按值查找 `4` 会返回第一个 `4`，而以第二个 `4` 的地址查找其前驱，会找到第一个 `4`。

看链 `sentinel → 4 → 7 → 9`。已知 `4` 是前驱，要插入 `5`，只需先让 `5` 指向 `7`，再让 `4` 指向 `5`。删除 `7` 时，只需让它的前驱绕过它、直接指向 `9`，然后释放 `7`。这两种修改都不必挪动其他结点。

若只给了 `7` 的地址，情况就不同了：`7->next` 能找到 `9`，却不能倒着找到 `4`。**知道目标，不等于知道前驱。** 在目标前插必须先找到它的前驱，再转为后插。先在目标后插、再交换数据并不等价：这样原先指向 `7` 的指针仍指向原结点，但该结点里已不是原来的数据。

按下标插入时，只需要找到间隙之前那个结点。在 `4 → 7 → 9` 中，下标 `3` 的前驱是 `9`，所以仍能插入；但它已经没有后继，不能删除下标 `3` 的元素。有序插入也通过找前驱完成：在 `2 → 4 → 4 → 7` 中插入 `4`，越过两个原有的 `4` 再接链。

> [!NOTE] 接口约定、错误处理与所有权
>
> 本节使用带头结点的无环单链表。`list_length` 只数数据结点；查询成功返回可修改的 **借用指针**，即允许通过指针访问或修改活着的结点，但不交付其所有权。
>
> | 接口 | 传入条件与结果 |
> | --- | --- |
> | `list_at`、`list_find_first` | 分别按下标取结点、按值返回第一个匹配结点，失败返回 `NULL`。 |
> | `list_insert_after` | 调用者已经定位到有效前驱，可以是头结点。 |
> | `list_insert_at`、`list_delete_at` | 插入接受 `0 <= index <= length`，删除接受 `0 <= index < length`，由函数定位前驱。 |
> | `list_insert_before`、`list_delete_node` | 目标为 `NULL` 或仍存活的结点。按地址寻找；头结点和表外结点都不匹配。 |
> | `list_insert_sorted` | 原表须按值非降序排列，新结点放在已有等值项之后。 |
>
> 因位置无效、目标不匹配或分配失败返回 `false` 时，表不变。新结点插入后归表所有；删除会释放指定结点，使指向它的借用指针失效，其他结点的地址不变。

#### 代码实现

```c
int list_length(const ListNode *sentinel)
{
    int length = 0;
    for (const ListNode *node = sentinel->next; node != NULL; node = node->next)
    {
        ++length;
    }
    return length;
}

static ListNode *list_predecessor_at(ListNode *sentinel, int index)
{
    if (index < 0)
    {
        return NULL;
    }
    ListNode *prev = sentinel;
    while (index > 0 && prev->next != NULL)
    {
        prev = prev->next;
        --index;
    }
    return index == 0 ? prev : NULL;
}

static ListNode *list_predecessor_of(ListNode *sentinel, const ListNode *target)
{
    ListNode *prev = sentinel;
    while (prev->next != NULL && prev->next != target)
    {
        prev = prev->next;
    }
    return prev->next != NULL ? prev : NULL;
}

ListNode *list_at(ListNode *sentinel, int index)
{
    ListNode *prev = list_predecessor_at(sentinel, index);
    return prev != NULL ? prev->next : NULL;
}

ListNode *list_find_first(ListNode *sentinel, int value)
{
    for (ListNode *node = sentinel->next; node != NULL; node = node->next)
    {
        if (node->value == value)
        {
            return node;
        }
    }
    return NULL;
}

bool list_insert_after(ListNode *prev, int value)
{
    ListNode *node = list_node_create(value, prev->next);
    if (node == NULL)
    {
        return false;
    }
    prev->next = node;
    return true;
}

bool list_insert_before(ListNode *sentinel, const ListNode *target, int value)
{
    ListNode *prev = list_predecessor_of(sentinel, target);
    return prev != NULL && list_insert_after(prev, value);
}

bool list_insert_at(ListNode *sentinel, int index, int value)
{
    ListNode *prev = list_predecessor_at(sentinel, index);
    return prev != NULL && list_insert_after(prev, value);
}

static bool list_delete_after(ListNode *prev)
{
    if (prev == NULL || prev->next == NULL)
    {
        return false;
    }
    ListNode *node = prev->next;
    prev->next = node->next;
    free(node);
    return true;
}

bool list_delete_node(ListNode *sentinel, const ListNode *target)
{
    return list_delete_after(list_predecessor_of(sentinel, target));
}

bool list_delete_at(ListNode *sentinel, int index)
{
    return list_delete_after(list_predecessor_at(sentinel, index));
}

bool list_insert_sorted(ListNode *sentinel, int value)
{
    ListNode *prev = sentinel;
    while (prev->next != NULL && prev->next->value <= value)
    {
        prev = prev->next;
    }
    return list_insert_after(prev, value);
}
```

#### 复杂度分析

| 操作 | 定位代价 | 定位后的工作 |
| --- | --- | --- |
| 已知前驱，后插或摘除后继 | 不再扫描 | 只改单个前驱的链接并分配或释放一个结点，$O(1)$ |
| 按下标插入或删除 | 最坏沿链走到尾部，$O(n)$ | 改链接，$O(1)$ |
| 只知道目标地址，在它前面插入或删除它 | 最坏扫完整条链找前驱，$O(n)$ | 改链接，$O(1)$ |
| 有序插入 | 最坏扫到尾部找插入点，$O(n)$ | 改链接，$O(1)$ |

因此，「单链表插入是 $O(1)$」只有在 **前驱已经可用** 时成立。按下标或按值查找、按结点找前驱都可能走过整表。本节的单链表不缓存长度，求长本身也要遍历，耗时 $O(n)$；它也不缓存尾指针，因此单独追加还要找尾。尾插建表中，`tail` 一直可用，才可以每次用 $O(1)$ 时间追加。

### 两链表第一个公共结点

#### 算法思想

两条无环链如果有公共结点，就会从那里起共用整个尾段（Y 形）。判断是否为同一个结点，比较的是地址而不是值。先数出两表长度，让较长的那条先走长度差步，此后两指针同步前进，第一次指向同一个非空结点时就找到了公共结点；如果一路没有相遇，最终同时到达 `NULL`，就没有公共结点。以 `5 → 6 → 7 → 8` 和 `4 → 7 → 8` 为例：长度差为 $1$，长链先走到 `6`，再同步前进便在 `7` 相遇。

> [!NOTE] 接口约定
>
> 两个参数都是首数据结点指针（带头结点时传 `sentinel.next`），两条链都须无环。函数不修改链；返回借用指针，没有公共结点时返回 `NULL`。

#### 代码实现

```c
static int list_count(const ListNode *first)
{
    int count = 0;
    for (const ListNode *node = first; node != NULL; node = node->next)
    {
        ++count;
    }
    return count;
}

ListNode *list_first_common(ListNode *a_first, ListNode *b_first)
{
    int difference = list_count(a_first) - list_count(b_first);
    ListNode *longer = difference >= 0 ? a_first : b_first;
    ListNode *shorter = difference >= 0 ? b_first : a_first;
    for (int i = difference >= 0 ? difference : -difference; i > 0; --i)
    {
        longer = longer->next;
    }
    while (longer != NULL && longer != shorter)
    {
        longer = longer->next;
        shorter = shorter->next;
    }
    return longer;
}
```

#### 复杂度分析

求长与同步扫描各走一遍两条链，时间 $O(m+n)$，辅助空间 $O(1)$。

### 就地稳定分区

#### 算法思想

若只要求非负数出现在负数之前，`0 → 3 → -5 → -2` 也是 `0 → -2 → -5 → 3` 的一种分区结果。但如果这些数来自按时间记录的数据，同组内部也可能需要维持原次序。要求每组内的相对顺序都不变，称为 **稳定**；本例的稳定结果只能是 `0 → 3 → -2 → -5`。

把已经见到的负数另接成一条临时链，按读到的顺序尾插；遇到非负数则留在原处。让 `prev` 指向已处理的非负前缀末端；这个前缀为空时，`prev` 指向头结点。下一项永远是 `prev->next`。遇到负数要摘下它，但 `prev` 不前移，否则可能跳过刚刚接回来的后继。

以 `0 → -2 → -5 → 3` 为例：

| 当前检查项 | 操作 | 主链 | 临时负数链 |
| --- | --- | --- | --- |
| `0` | 保留，`prev` 移到 `0` | `0 → -2 → -5 → 3` | 空 |
| `-2` | 从 `0` 后摘下并尾插；`prev` 留在 `0` | `0 → -5 → 3` | `-2` |
| `-5` | 再从 `0` 后摘下并尾插；`prev` 仍在 `0` | `0 → 3` | `-2 → -5` |
| `3` | 保留，`prev` 移到 `3` | `0 → 3` | `-2 → -5` |

![稳定分区的中间状态：已摘下 −2，下一步摘 −5](./data-structure-02-linear-list/stable-partition.png)

图中的实线是摘下 `-2` 后的现有链接；虚线是接下来要写的链接：`0` 越过 `-5` 接到 `3`，负数链的尾结点 `-2` 接到 `-5`。扫描结束后，`prev` 指向 `3`，把临时负数链接在它后面即可。

> [!NOTE] 接口约定与边界
>
> 输入为带头结点的无环单链表。函数只重接已有的数据结点，不分配、不释放、不交换数据；原头结点和已有结点的地址、载荷与所有权不变，借用指针仍指向原结点。全负时 `prev` 一直在头结点，最后将负数链接回表首；全非负时负数链为空，末尾仍接 `NULL`；空表也不需要特判。

#### 代码实现

```c
void list_partition_nonnegative_first(ListNode *sentinel)
{
    ListNode negative_sentinel = {0};
    ListNode *negative_tail = &negative_sentinel;
    ListNode *prev = sentinel;
    while (prev->next != NULL)
    {
        ListNode *node = prev->next;
        if (node->value >= 0)
        {
            prev = node;
        }
        else
        {
            prev->next = node->next;
            node->next = NULL;
            negative_tail->next = node;
            negative_tail = node;
        }
    }
    prev->next = negative_sentinel.next;
}
```

#### 复杂度分析

每轮恰好处理一个结点，时间 $O(n)$，辅助空间 $O(1)$。临时头结点在栈上，只用它的 `next` 找负数链的首项；最终没有任何链接指向该临时对象。

#### 按给定阈值稳定分区

上面的例子按正负收集结点；若改为把值小于 $x$ 的结点放到其他结点前面，还可以让两组各用一条临时带头链。扫描时先保存后继、摘下当前结点，再按 `value < x` 的真假尾插。最后把两组相接。尾插使两组都保持原序；即使题目只要求前组稳定，也不必打乱后组。全小于 $x$、全不小于 $x$ 时，临时头结点也能统一处理空组。

> [!NOTE] 接口约定
>
> 传入带头结点的无环单链表。函数只重接已有结点，不分配、不释放、不改数据；结点地址、所有权及两组各自的原相对顺序不变。

```c
void list_partition_by_value(ListNode *sentinel, int x)
{
    ListNode less_sentinel = {0};
    ListNode rest_sentinel = {0};
    ListNode *less_tail = &less_sentinel;
    ListNode *rest_tail = &rest_sentinel;
    ListNode *node = sentinel->next;
    while (node != NULL)
    {
        ListNode *next = node->next;
        node->next = NULL;
        if (node->value < x)
        {
            less_tail->next = node;
            less_tail = node;
        }
        else
        {
            rest_tail->next = node;
            rest_tail = node;
        }
        node = next;
    }
    less_tail->next = rest_sentinel.next;
    sentinel->next = less_sentinel.next;
}
```

每个结点只扫描一次，时间 $O(n)$，两条临时链只需要常数个指针和头结点，辅助空间 $O(1)$。

## 循环链表／改变结束条件

普通线性链走到尾部就结束。若任务需要反复访问一串对象，或者希望从尾部快速回到首项，可以把尾部接回入口。这种实现称为 **循环链表**。变成环的是存储链接，逻辑上仍可用头结点标出首尾的分界。

![带头结点的单向循环和双向循环，两种环各含两个数据结点](./data-structure-02-linear-list/rings.png)

图中两种环都有两个数据结点。单向环沿 `next` 绕一圈，尾结点的后继就是头结点；双向环还可以反着走，头结点沿 `prev` 能直接找到末项。

### 单向循环链表

#### 尾指针找首尾

在带头结点的单向环中，末项的 `next` 指回头结点；空表让头结点指向自己。从环中任一结点沿 `next` 都能访问整个表。若要按表的逻辑顺序访问数据，就从首数据结点出发，遇到头结点时结束，而不是等待 `NULL`。

只保存头指针时，顺着它的 `next` 就能找到首项，但仍得走一圈才能认出尾项。若改为保存 `tail`，尾项已知，沿 `tail->next` 能找到头结点，再走一步就到首项。空表时约定 `tail` 就是头结点，这时不能把它当成数据。

#### 串联、清理

**串联** 是把源环的数据结点接到目标环的末尾，不搬动两个头结点。图中 `A` 是目标环的头结点，`B` 是源环的头结点；串联前，`2` 绕回 `A`，`8` 绕回 `B`。

![串联前有两个独立的环；串联后 1、2、7、8 同属目标环，源环只剩头结点](./data-structure-02-linear-list/ring-append.png)

先记住 `A` 的地址——它就在 `2->next` 里，接下来这个链接会被覆盖。然后依次改图中高亮的三条链接：

1. 把 `2->next` 改为指向 `7`，接上源环的数据链。`7` 是沿 `B->next` 找到的，不需要从头扫描。
2. 把 `8->next` 改为指向刚才记下的 `A`，让接好的长链重新成环。目标环的尾指针也从 `2` 移到 `8`。
3. 把 `B->next` 改为指向 `B` 自己。源环没了数据，尾指针也回到 `B`，成为空环。

若目标环为空，它原来的 `tail` 就指向 `A`，第 1 步写的自然是 `A->next`，不用另写一套接法。若源环为空，没有数据可接，直接返回。

清理时，先把末项指向头结点的链接改为 `NULL`，就可复用线性链的释放方法，最后把头结点恢复为空环。

> [!NOTE] 接口约定与所有权
>
> 表对象和头结点由调用者提供。两个表不得共用头结点，使用期间头结点地址必须保持不变。`circular_list_init` 用于尚不拥有数据结点的对象；`circular_list_clear` 释放数据结点，保留可复用的空环。
>
> `circular_list_append` 要求两表互不相交，结果次序为「目标在前、来源在后」。源数据结点的所有权转给目标，源恢复为空环；两个头结点都不释放，存活数据结点的地址不变。`circular_list_push_back` 分配失败时返回 `false`，表不变。

#### 代码实现

```c
typedef struct
{
    ListNode *tail;
} CircularList;

void circular_list_init(CircularList *list, ListNode *sentinel)
{
    sentinel->next = sentinel;
    list->tail = sentinel;
}

bool circular_list_push_back(CircularList *list, int value)
{
    if (!list_insert_after(list->tail, value))
    {
        return false;
    }
    list->tail = list->tail->next;
    return true;
}

void circular_list_append(CircularList *dest, CircularList *source)
{
    ListNode *source_sentinel = source->tail->next;
    if (source->tail == source_sentinel)
    {
        return;
    }
    ListNode *dest_sentinel = dest->tail->next;
    dest->tail->next = source_sentinel->next;
    source->tail->next = dest_sentinel;
    dest->tail = source->tail;
    circular_list_init(source, source_sentinel);
}

void circular_list_clear(CircularList *list)
{
    ListNode *sentinel = list->tail->next;
    if (list->tail != sentinel)
    {
        list->tail->next = NULL;
        list_clear(&sentinel->next);
    }
    circular_list_init(list, sentinel);
}
```

#### 复杂度分析

只存头指针时，取首 $O(1)$，取尾 $O(n)$；串联两表通常要分别遍历到尾部，定位花 $O(n+m)$（空表以头结点为尾）。保存尾指针时，取首、取尾都为 $O(1)$，串联和尾插也不需要扫描，均为 $O(1)$。清理仍要释放每个数据结点，耗时 $O(n)$。

### 双向循环链表

#### 算法思想

在单链表中，即使拿到了目标地址，也不一定知道该改哪个前驱。如果需要频繁删除已知结点，可以在每个结点中另存一个 `prev`，让它直接指向前驱。这就是 **双向链表**；把首尾通过头结点接成环，就是带头结点的双向循环链表。

在双向环中，沿任一方向走一步再往回走，应当回到原结点。即对环中任意 `node`，都有 `node->prev->next == node` 和 `node->next->prev == node`。因此插入时，新结点先分别指向左右邻居，两位邻居再反过来指向它；删除时，让两位邻居互相指向即可。

例如，把 `7` 插在 `4` 和 `9` 之间，令 `7` 的前驱为 `4`、后继为 `9`，再使 `4` 的后继和 `9` 的前驱都变成 `7`。若表里只有一个数据结点，那么删除时两位邻居其实是同一个头结点，写完两个方向就恢复为空环。

`sentinel->next` 和 `sentinel->prev` 分别给出首尾；空表时两个链接都回指头结点，没有数据结点可返回。

> [!NOTE] 接口约定与所有权
>
> 这组接口统一用 `circular_dlist_` 作前缀：`circular` 表示成环，`dlist` 是 *doubly linked list*（双向链表）的缩写。
>
> `circular_dlist_init` 初始化调用者提供的头结点，要求没有尚待释放的数据结点。成环后头结点不能搬动。前插和后插要求提供环中已定位的结点，允许它是头结点；插入成功时新结点归环所有，分配失败不改变环。
>
> `circular_dlist_delete_node` 的目标必须是环中的数据结点，不能删除头结点。删除释放目标，其借用指针随之失效。`circular_dlist_clear` 释放所有数据结点，保留头结点和可复用的空环。

#### 代码实现

```c
typedef struct CircularDListNode
{
    int value;
    struct CircularDListNode *prev;
    struct CircularDListNode *next;
} CircularDListNode;

void circular_dlist_init(CircularDListNode *sentinel)
{
    sentinel->prev = sentinel;
    sentinel->next = sentinel;
}

bool circular_dlist_insert_after(CircularDListNode *prev, int value)
{
    CircularDListNode *node = malloc(sizeof *node);
    if (node == NULL)
    {
        return false;
    }
    CircularDListNode *next = prev->next;
    *node = (CircularDListNode){.value = value, .prev = prev, .next = next};
    next->prev = node;
    prev->next = node;
    return true;
}

bool circular_dlist_insert_before(CircularDListNode *next, int value)
{
    return circular_dlist_insert_after(next->prev, value);
}

void circular_dlist_delete_node(CircularDListNode *node)
{
    node->prev->next = node->next;
    node->next->prev = node->prev;
    free(node);
}

void circular_dlist_clear(CircularDListNode *sentinel)
{
    CircularDListNode *node = sentinel->next;
    circular_dlist_init(sentinel);
    while (node != sentinel)
    {
        CircularDListNode *next = node->next;
        free(node);
        node = next;
    }
}
```

#### 复杂度分析

前插、后插、删除在 **不含定位** 时均为 $O(1)$。双向链接解决的是从已知结点找邻居的问题，不会让按位序或按值查找变成随机存取；这两种查找仍可能扫描全表。清理耗时 $O(n)$。双向环因此适合频繁摘除已知结点或频繁操作首尾，代价是每个结点多存一个指针。

### 约瑟夫问题

#### 算法思想

$n$ 人围成一圈，从 $1$ 开始报数，报到 $k$ 的人出列，接着由其后面的人重新从 $1$ 报数。用循环链表模拟时，从本轮第一个报数的人出发，沿 `next` 走 $k-1$ 步，就到达要摘下的结点。但若只问谁最后留下，不必真的把每个人摘掉：**第一人出列后，剩下的人只是换了报数起点**。

例如，原来的下标是 `0, 1, 2, 3, 4`，每次报到 `3` 出列。第一轮删掉原下标 `2`，下一轮从 `3` 开始报数，所以剩下的人按报数顺序是 `3, 4, 0, 1`。把他们重新编号为 `0, 1, 2, 3`，就是一个四人问题。新下标 `0` 对应原下标 `3`；新下标 `2` 加上 `3` 得到 `5`，绕回原圈就是 `0`。因此，把新下标换回原下标，要**加上 $k$，再对原来的人数取模**。

记 $f(i)$ 为 $i$ 人时存活者的下标。一人时 $f(1)=0$，每次用 $f(i)=(f(i-1)+k)\bmod i$ 换回大一圈里的下标。上例从一人推到五人，依次得到 `0, 1, 1, 0, 3`，因此最后留下的是原下标 `3`，即第 `4` 人。

> [!NOTE] 接口约定
>
> 要求 `n >= 1`、`k >= 1`，返回 $1$ 到 $n$ 之间的编号。这个递推只求最后留下的人，不给出出列顺序；若要得到出列顺序，可以用循环链表或数组模拟。

#### 代码实现

直接写 `(survivor + k) % size` 可能在取模前溢出。先算 `offset = k % size`：如果 `survivor >= size - offset`，说明这一步会绕过圈尾，直接减去 `size - offset`；否则可以安全相加。人数只在 `size < n` 时递增，因此 `n` 取到 `INT_MAX` 时也不会再递增一次。

```c
int josephus_survivor(int n, int k)
{
    int survivor = 0;
    int size = 1;
    while (size < n)
    {
        ++size;
        int offset = k % size;
        int wrap = size - offset;
        survivor = survivor >= wrap ? survivor - wrap : survivor + offset;
    }
    return survivor + 1;
}
```

#### 复杂度分析

递推 $n-1$ 轮，时间 $O(n)$，辅助空间 $O(1)$；循环链表模拟法则需要 $O(n)$ 空间建圈，每轮 $O(k)$。

## 怎样选择存储结构

先问调用者通常能给出什么位置线索。「经常插入」本身还不足以选择链表：若总是只给下标，单链表可能每次都得扫描；若调用者已经持有前驱，改链的代价才真正比搬移后缀低。

| 操作 | 本章／顺序表 | 本章／无长度缓存、无尾缓存的单链表 |
| --- | --- | --- |
| 取长度或按下标访问 | $O(1)$ | 求长 $O(n)$；按下标访问最坏 $O(n)$ |
| 无序按值查找 | 最坏 $O(n)$ | 最坏 $O(n)$ |
| 有序按值查找 | 可以折半，$O(\log n)$ | 不能直接访问逻辑中点，通常顺序扫描，最坏 $O(n)$ |
| 在任意下标插入或删除 | 定位 $O(1)$，搬移最坏 $O(n)$ | 找前驱最坏 $O(n)$，改链接 $O(1)$ |
| 已给出修改位置的插入或删除 | 已知下标仍可能要搬移 | 已知前驱时 $O(1)$ |
| 尾插 | 未满时 $O(1)$ | 含定位 $O(n)$，保存尾指针时 $O(1)$ |

例如，常按编号读取第 $i$ 项，或想对有序数据折半查找，优先考虑顺序表。元素个数已知、希望紧凑存放时，连续数组也合适。若数据逐步到来且不知道最大长度，链式存储可以按需分配和回收，不必为最大长度预留整块空间。若主要操作是反复摘除手中已有地址的结点，双向环比不记录前驱的单链表更适合。

**结点存储密度** 是载荷占用量与结点占用量之比。纯载荷数组的有效单元只存数据，单元密度为 $1$；链式结点还要存链接，并可能有对齐填充，因此密度小于 $1$。不过，单元密度不是整个表的空间使用率。例如，容量为 $1024$ 的数组只存了 $3$ 项，虽然这 $3$ 个单元没有额外链接，仍有大量空间闲置。比较整个表还要计入空闲容量、头结点以及分配器开销等。

## 顺序表／批量处理

### 删除所有指定值

#### 算法思想

在 `[1, 4, 4, 4, 7, 9]` 中删除所有 `4`，可以连续调用三次单项删除，但这样会反复搬 `7` 和 `9`。若把三个 `4` 留下的空缺当成一个区间，就只要搬后缀一次。

只要表有序，不管非降序还是非升序，等值项都连续。找到第一个匹配的下标 `first`，再沿这一段找到尾后下标 `end`。本例中 `first = 1`、`end = 4`，把 `[end, length)` 搬到从 `first` 开始的位置，最后减去 `end - first`。未命中时不搬移；若匹配段直达表尾，则 `end == length`，没有后缀需要搬。

无序表里，要删的值可能分散在不同位置。例如，从 `[4, 1, 4, 7]` 删除 `4`，可以把 `1` 和 `7` 过滤到辅助数组，再复制回原表；也可以直接把保留项写回原表。这种做法称为 **就地压缩**，也适用于有序表。

![从同一个数组中删除两个 4：read 依次读四个槽位，write 只在保留一项后右移，最后只保留前两个槽位](./data-structure-02-linear-list/array-compaction.png)

图中每行显示处理当前项 **之前** 的数组，最后一行是结果。`read` 指向当前要检查的项，每轮都前进一步；`write` 指向下一项要写的位置，只在保留一项时前进。已经保留下来的前缀用高亮方框表示。因为 `write` 不会跑到 `read` 前面，写入不会覆盖尚未读过的值；保留项按读到的顺序写入，相对次序不变。最后把 `length` 改成 `write` 的值 `2`，虚框里的旧值不用擦除，也不再属于这张表。

> [!NOTE] 接口约定
>
> `seq_remove_all_sorted` 要求输入有序（两种排序方向均可）；`seq_remove_all` 不要求有序。两者直接更新原表的有效区间，不改未被删除元素的相对顺序。

#### 代码实现

```c
void seq_remove_all_sorted(SeqList *list, int value)
{
    int first = seq_find_first(list, value);
    if (first < 0)
    {
        return;
    }
    int end = first + 1;
    while (end < list->length && list->data[end] == value)
    {
        ++end;
    }
    int removed = end - first;
    for (int i = end; i < list->length; ++i)
    {
        list->data[i - removed] = list->data[i];
    }
    list->length -= removed;
}

void seq_remove_all(SeqList *list, int value)
{
    int write = 0;
    for (int read = 0; read < list->length; ++read)
    {
        if (list->data[read] != value)
        {
            if (write != read)
            {
                list->data[write] = list->data[read];
            }
            ++write;
        }
    }
    list->length = write;
}
```

#### 复杂度分析

逐个删除命中项最坏耗时 $O(n^2)$。两种批量实现含查找均最坏 $O(n)$，辅助空间 $O(1)$；过滤到辅助数组再复制回的做法时间、辅助空间均为 $O(n)$。有序版本也可以用适合排序方向的两次折半查找确定区间，但即使查找变快，后缀搬移仍可能花线性时间。

### 每个值只保留第一次

#### 算法思想

去重沿用上一节的就地压缩：`read` 逐项读，`write` 记着下一项要写的位置。变的只是「要不要留」的判断。删除指定值时，读到目标值就跳过；去重时，**只有这个值已经被保留过，才跳过**。

以无序表 `[2, 5, 2, 8]` 为例。刚开始一项都没留下，`write = 0`。每次只在已经保留的部分里找当前值：

| `read` 读到 | 怎么决定 | 本轮后保留的部分 | 本轮后的 `write` |
| --- | --- | --- | --- |
| `2`（下标 `0`） | 没见过，保留在下标 `0` | `[2]` | `1` |
| `5`（下标 `1`） | `[2]` 里没有 `5`，保留在下标 `1` | `[2, 5]` | `2` |
| `2`（下标 `2`） | `[2, 5]` 里已有 `2`，跳过 | `[2, 5]` | `2` |
| `8`（下标 `3`） | `[2, 5]` 里没有 `8`，写到下标 `2`，盖掉刚跳过的 `2` | `[2, 5, 8]` | `3` |

表里的「保留部分」不是另一个数组，而是原数组的前 `write` 项。跳过第二个 `2` 时，`read` 继续向前，`write` 留在原位，等下一项值得保留的值来填。扫描结束后令 `length = write`，后面的旧值不用擦除。

**有序表可以少查一些。** 相同的值总是挨在一起。例如在 `[2, 2, 5, 5, 8]` 中，读到第二个 `5` 时，第一个 `5` 已经被保留，必然还在保留部分的末尾。因此只需与最后一个保留项比较；如果还没有保留任何项，就直接留下当前值。无序表里，两个 `2` 之间可以夹着一个 `5`，只看末尾就会漏掉重复项。

> [!NOTE] 接口约定
>
> `seq_unique_sorted` 要求输入有序；`seq_unique` 不要求有序。两者都保留每个值的第一次出现，保持保留项原顺序，支持空表。

#### 代码实现

```c
void seq_unique_sorted(SeqList *list)
{
    int write = 0;
    for (int read = 0; read < list->length; ++read)
    {
        if (write == 0 || list->data[read] != list->data[write - 1])
        {
            if (write != read)
            {
                list->data[write] = list->data[read];
            }
            ++write;
        }
    }
    list->length = write;
}

void seq_unique(SeqList *list)
{
    int write = 0;
    for (int read = 0; read < list->length; ++read)
    {
        int value = list->data[read];
        int i = 0;
        while (i < write && list->data[i] != value)
        {
            ++i;
        }
        if (i == write)
        {
            if (write != read)
            {
                list->data[write] = value;
            }
            ++write;
        }
    }
    list->length = write;
}
```

#### 复杂度分析

两种实现均用 $O(1)$ 辅助空间。有序版每项只需一次判断，共 $O(n)$；无序版最坏要反复扫描不断变长的前缀，共 $O(n^2)$。若允许用散列表记录见过的值，可用 $O(n)$ 额外空间换取期望 $O(n)$ 时间。

### 两个有序顺序表归并

#### 算法思想

三个下标分别指向两个原有序顺序表的当前项与结果顺序表的末尾，每次把原顺序表当前项的较小者写入结果顺序表；一顺序表用尽后，另一顺序表剩下的部分已经有序，整段复制即可。值相等时取前者，结果稳定。以 `[1, 3, 5]` 与 `[2, 3, 6]` 为例，结果为 `[1, 2, 3, 3, 5, 6]`。

> [!NOTE] 接口约定
>
> `a`、`b` 须非降序，`out` 不得与 `a`、`b` 的存储重叠。`a` 与 `b` 的长度之和超过 `SEQ_CAPACITY` 时返回 `false`，此时 `out` 不变；成功时 `out` 的有效区间被整体覆盖。

#### 代码实现

```c
bool seq_merge_sorted(const SeqList *a, const SeqList *b, SeqList *out)
{
    if (a->length + b->length > SEQ_CAPACITY)
    {
        return false;
    }
    int i = 0;
    int j = 0;
    int write = 0;
    while (i < a->length && j < b->length)
    {
        if (a->data[i] <= b->data[j])
        {
            out->data[write++] = a->data[i++];
        }
        else
        {
            out->data[write++] = b->data[j++];
        }
    }
    while (i < a->length)
    {
        out->data[write++] = a->data[i++];
    }
    while (j < b->length)
    {
        out->data[write++] = b->data[j++];
    }
    out->length = write;
    return true;
}
```

#### 复杂度分析

两表各扫描一遍，时间 $O(m+n)$；除输出外辅助空间 $O(1)$。

### 两个有序顺序表求交集

#### 算法思想

求交集可以想成在两张表之间 **一对一配对**：两个值相等的元素配成一对，结果保留一项；配过的元素不能再用。例如，`[1, 1, 2, 5]` 与 `[1, 2, 2, 7]` 中，`1` 在左表出现两次、右表出现一次，所以只能配一对；`2` 在左表出现一次、右表出现两次，也只能配一对。`5` 和 `7` 找不到同值项，结果是 `[1, 2]`。一个值出现的次数叫 **重数**。本例中，我们按重数取较小者——这就是说，取两边出现 **次数** 中较小的那个。若两边各有两个 `1`，结果也会保留两个 `1`。

两张表都按非降序排列，所以用两个下标分别指向各表第一项尚未处理的元素。当前两项相等时，保留一项，两个下标都前进一步，因为这两项都已配对。当前两项不等时，只推进值较小的一边：另一边连当前项都比它大，后面的项也不会与它相等。一张表走完就停止，因为剩下的项已无从配对。

> [!NOTE] 接口约定
>
> 两表须非降序，且不得是同一个对象。结果就地写回 `a` 的前缀，`a` 的长度变为交集大小，`b` 不变；保留项保持原相对顺序。

#### 代码实现

```c
void seq_intersect_sorted(SeqList *a, const SeqList *b)
{
    int i = 0;
    int j = 0;
    int write = 0;
    while (i < a->length && j < b->length)
    {
        if (a->data[i] < b->data[j])
        {
            ++i;
        }
        else if (a->data[i] > b->data[j])
        {
            ++j;
        }
        else
        {
            a->data[write++] = a->data[i];
            ++i;
            ++j;
        }
    }
    a->length = write;
}
```

#### 复杂度分析

两个下标都只向前走，时间 $O(m+n)$，辅助空间 $O(1)$。

### 顺序表分区

#### 算法思想

仍以 `[0, -2, -5, 3]` 为例。稳定版先统计非负项：共有两项，所以工作区下标 `0`、`1` 留给非负项，下标 `2`、`3` 留给负项。再从左到右读入 `0`、`-2`、`-5`、`3`，两组各自向后写，得到 `[0, 3, -2, -5]`，最后复制回原表。因为每组都按读入顺序写入，组内不会换序。

若不要求稳定，可以用 `left`、`right` 标出尚未确认的闭区间。左端跳过本来就正确的非负项，右端跳过本来就正确的负项。两端都停下且还没相遇，就找到了一对放错的项，交换后收窄区间。本例会交换 `-2` 和 `3`，得到 `[0, 3, -5, -2]`。它仍然是正确的分区结果，却交换了两个负数的相对次序。两下标相遇或交错时停止；只剩一项时，它无论属于哪组都已在两段之间，不必交换。

> [!NOTE] 接口约定与所有权
>
> `seq_partition_nonnegative_first_stable` 要求调用者提供至少 `length` 个单元的可写工作区，工作区不得与表重叠，所有权不转移；空表可以传 `NULL`。`seq_partition_nonnegative_first` 不需要工作区，也不保证稳定。两个函数都不改变表长。

#### 代码实现

```c
void seq_partition_nonnegative_first_stable(SeqList *list, int *workspace)
{
    int nonnegative_count = 0;
    for (int i = 0; i < list->length; ++i)
    {
        if (list->data[i] >= 0)
        {
            ++nonnegative_count;
        }
    }
    int nonnegative = 0;
    for (int i = 0; i < list->length; ++i)
    {
        int value = list->data[i];
        if (value >= 0)
        {
            workspace[nonnegative++] = value;
        }
        else
        {
            workspace[nonnegative_count++] = value;
        }
    }
    for (int i = 0; i < list->length; ++i)
    {
        list->data[i] = workspace[i];
    }
}

void seq_partition_nonnegative_first(SeqList *list)
{
    int left = 0;
    int right = list->length - 1;
    while (left < right)
    {
        while (left < right && list->data[left] >= 0)
        {
            ++left;
        }
        while (left < right && list->data[right] < 0)
        {
            --right;
        }
        if (left < right)
        {
            int value = list->data[left];
            list->data[left++] = list->data[right];
            list->data[right--] = value;
        }
    }
}
```

#### 复杂度分析

| 本节实现 | 组内顺序 | 时间 | 辅助空间 |
| --- | --- | --- | --- |
| 先计数，再分类写入工作区并复制回来 | 稳定 | $O(n)$（含计数和复制） | $O(n)$ |
| 从两端寻找错位项并交换 | 不保证稳定 | $O(n)$（左右下标只向内走） | $O(1)$ |

### 让值的奇偶与下标的奇偶一致

前面的顺序表分区按**值**分组，把元素集中到连续的一端。另一类问题按**下标**分组：偶下标放偶数，奇下标放奇数。以 `[3, 2, 4, 1]` 为例，下标 `0` 上的 `3` 和下标 `1` 上的 `2` 都放错了，交换一次能修好两个位置。

用两个下标分别从 `0`、`1` 出发，各以步长 $2$ 找错位项，找到一对就交换。表中奇偶值各半，奇偶下标也各半，所以两类错位数相等：一边找完时，另一边不会剩下错位项。判断奇数用 `value % 2 != 0`，以兼容负奇数。

> [!NOTE] 接口约定
>
> 表长须为偶数且奇偶值各半；空表已满足条件。只交换元素，不改变表长，不保证稳定。

```c
void seq_parity_align(SeqList *list)
{
    int even = 0;
    int odd = 1;
    while (even < list->length && odd < list->length)
    {
        while (even < list->length && list->data[even] % 2 == 0)
        {
            even += 2;
        }
        while (odd < list->length && list->data[odd] % 2 != 0)
        {
            odd += 2;
        }
        if (even < list->length && odd < list->length)
        {
            int value = list->data[even];
            list->data[even] = list->data[odd];
            list->data[odd] = value;
            even += 2;
            odd += 2;
        }
    }
}
```

两个下标各自只往前走，时间 $O(n)$，辅助空间 $O(1)$。

## 用下标链接／用指针重组

### 静态链表

如果只能用一段预先分配的数组，不能为每个结点单独申请内存，或者不能存储机器指针，是否还能用「记下后继」来表达顺序？可以——后继不一定要用地址表示，只要能够唯一标识下一个结点，就能找到它。在数组里，槽位下标正好可以充当这个标识。

**静态链表** 把结点放在同一数组中，每个结点保存数据域和后继下标。这个下标称为 **游标**，作用相当于 `next`。例如，约定 `0` 号单元作头结点、游标值 `0` 表示到达链尾，数据只放在其余单元。若游标路径是 `0 → 3 → 1 → 0`，就先读槽 `3`，再读槽 `1`；最后一个 `0` 是结束标志，不能当成数据继续读。

#### 算法思想

已知前驱在槽 `3`，要在它与槽 `1` 之间插入一项，可以先取空闲槽 `2`，令槽 `2` 的游标指向原后继 `1`，再让槽 `3` 指向 `2`。删除刚插入的项时，先让 `3` 直接指向 `1`，再回收槽 `2`。没有空闲槽时，插入失败，不能覆盖已有元素。

可以用游标 `-1` 标出空闲槽，每次线性扫描寻找；也可以把空闲槽单独组成一条空闲链，从链首取还，耗时 $O(1)$。注意，数组可以直接访问「槽 `1`」，却不能直接访问「逻辑下标 `1`」：后者仍需沿游标找到第二项。即使链上的值有序，找到逻辑中点也需要沿链走，不能照搬有序数组的 $O(\log n)$ 折半查找。

> [!NOTE] 接口约定
>
> `prev` 必须是当前链中的槽号（头结点 `0` 或某个数据槽）；已被删除或仍在空闲链中的槽号不是合法前驱。空闲链为空（`free_head == 0`）时插入返回 `false`，表不变。表头插入就是 `static_list_insert_after(list, 0, value)`；尾插须先沿游标找到尾槽。

#### 代码实现

```c
#define STATIC_CAPACITY 1024

typedef struct
{
    int value;
    int next;
} StaticNode;

typedef struct
{
    StaticNode slots[STATIC_CAPACITY];
    int free_head;
    int length;
} StaticList;

void static_list_init(StaticList *list)
{
    list->slots[0].next = 0;
    for (int i = 1; i < STATIC_CAPACITY - 1; ++i)
    {
        list->slots[i].next = i + 1;
    }
    list->slots[STATIC_CAPACITY - 1].next = 0;
    list->free_head = 1;
    list->length = 0;
}

bool static_list_insert_after(StaticList *list, int prev, int value)
{
    if (list->free_head == 0)
    {
        return false;
    }
    int slot = list->free_head;
    list->free_head = list->slots[slot].next;
    list->slots[slot].value = value;
    list->slots[slot].next = list->slots[prev].next;
    list->slots[prev].next = slot;
    ++list->length;
    return true;
}

bool static_list_delete_after(StaticList *list, int prev)
{
    int slot = list->slots[prev].next;
    if (slot == 0)
    {
        return false;
    }
    list->slots[prev].next = list->slots[slot].next;
    list->slots[slot].next = list->free_head;
    list->free_head = slot;
    --list->length;
    return true;
}

int static_list_find_first(const StaticList *list, int value)
{
    for (int slot = list->slots[0].next; slot != 0; slot = list->slots[slot].next)
    {
        if (list->slots[slot].value == value)
        {
            return slot;
        }
    }
    return -1;
}
```

#### 复杂度分析

初始化要串好整条空闲链，耗时 $O(\text{STATIC\_CAPACITY})$。已知前驱槽号时插入、删除都是 $O(1)$（含取还空闲槽）；按值查找与沿游标找尾都是 $O(n)$；长度由 `length` 字段缓存，求长 $O(1)$。

### 判断链中是否存在环

如果一条本应在 `NULL` 处结束的链意外接回前面的结点，普通遍历就会反复经过同一段。要判断是否重复经过结点，可以保存所有访问过的地址；如果不想用随结点数增长的空间，可以比较两个步速不同的指针。

#### 算法思想／Floyd 快慢指针

两个指针从同一个首结点出发，每轮先让慢指针走一步、快指针走两步，再比较地址。不能在出发前比较，因为两指针起初当然相同。快指针到达 `NULL`，或者下一轮已不能走满两步，就说明链有终点，没有环。

例如 `1 → 2 → 3 → 4`，再让 `4` 接回 `2`。第一轮慢指针到 `2`、快指针到 `3`；第二轮分别到 `3`、`2`；第三轮都到 `4`，因此检测到环。一般地，两指针都进入环后，快指针每轮相对慢指针多走一步。若将距离按环长取模，每轮都向相遇推进一格，终会出现两者距离为零的一轮。

> [!NOTE] 接口约定
>
> `list_has_cycle` 接收首数据结点指针（带头结点时传 `sentinel.next`），不修改链。空链无环，结点指向自身则有环。比较的是结点地址，不是载荷。如果存储结构本来就约定为循环链表，检测出环不代表结构错误。

#### 代码实现

```c
bool list_has_cycle(const ListNode *first)
{
    const ListNode *slow = first;
    const ListNode *fast = first;
    while (fast != NULL && fast->next != NULL)
    {
        slow = slow->next;
        fast = fast->next->next;
        if (slow == fast)
        {
            return true;
        }
    }
    return false;
}
```

#### 复杂度分析

设 $n$ 为可达的不同结点数。无环时快指针走到末尾就停止；有环时进环后至多再走环长那么多轮就会相遇。因此时间 $O(n)$，辅助空间 $O(1)$。

### 求环的入口结点

#### 算法思想

先用快慢指针找到相遇点；相遇后让一个指针回到表首，两者都每次走一步，再次相遇处就是入口。

设表首到入口有 $a$ 步，环长为 $c$，入口沿环走到第一次相遇点的最短前进距离为 $b$（$0\le b<c$）。慢指针实际走了 $t=a+b+qc$ 步，其中 $q$ 是它进入环后走过的整圈数。例如，表首就是一个三结点环的入口时，第一次相遇就在入口：$a=b=0$，慢指针却已经走了 $3$ 步。

快指针走了 $2t$ 步。两者在环上相遇，步数之差 $t$ 必为 $c$ 的整数倍，所以 $a+b\equiv 0\pmod c$。从相遇点再走 $a$ 步，就恰好回到入口；从表首走同样的 $a$ 步，也恰好到达入口。表首一侧在这之前还没进环，不可能提前相遇。

> [!NOTE] 接口约定
>
> 参数是首数据结点指针（带头结点时传 `sentinel.next`），不修改链。无环时返回 `NULL`；有环时返回的借用指针指向入口结点。

#### 代码实现

```c
ListNode *list_cycle_entry(ListNode *first)
{
    ListNode *slow = first;
    ListNode *fast = first;
    while (fast != NULL && fast->next != NULL)
    {
        slow = slow->next;
        fast = fast->next->next;
        if (slow == fast)
        {
            ListNode *entry = first;
            while (entry != slow)
            {
                entry = entry->next;
                slow = slow->next;
            }
            return entry;
        }
    }
    return NULL;
}
```

#### 复杂度分析

找相遇点与找入口各扫过不超过表长加环长的结点数，时间 $O(n)$，辅助空间 $O(1)$。

### 按位序奇偶拆成两表

#### 算法思想

如果要把链表中交替出现的两路数据拆开，即位序为奇数的拆成一路，位序为偶数的拆成一路。例如，`8 → 7 → 6 → 5 → 4` 按位序拆成 `8 → 6 → 4` 和 `7 → 5`。

让 `odd` 指向当前奇位结点。先从 `8` 后摘下 `7`，尾插到偶位表；主链此时仍从 `8` 接到 `6`，所以沿它走一步正好来到下一奇位。接下来从 `6` 后摘下 `5`。最后到了 `4`，没有后继可摘，就结束。由于偶位项按遇到的次序尾插，两条结果链都维持各自的原顺序。

> [!NOTE] 接口约定与所有权
>
> 调用者提供两个不同的头结点：原表无环，偶位表原本为空。过程不分配也不释放结点；被摘下的结点转归偶位表，地址不变。空表以及末尾只剩一个奇位结点时，不再执行摘取。

#### 代码实现

```c
void list_split_odd_even(ListNode *odd_sentinel, ListNode *even_sentinel)
{
    ListNode *even_tail = even_sentinel;
    ListNode *odd = odd_sentinel->next;
    while (odd != NULL && odd->next != NULL)
    {
        ListNode *even = odd->next;
        odd->next = even->next;
        even->next = NULL;
        even_tail->next = even;
        even_tail = even;
        odd = odd->next;
    }
}
```

#### 复杂度分析

一次扫描即可完成，时间 $O(n)$，辅助空间 $O(1)$。

### 交换相邻奇偶位结点

如果不分成两表，而是把相邻的奇、偶位结点两两交换，就按原位序处理 $(1,2),(3,4),\ldots$。先看一对：`prev → first → second → 后续`。把 `second` 原来的后继存在 `rest`，再让 `second` 指向 `first`、让 `first` 接回 `rest`、让 `prev` 指向 `second`。交换完以后，`first` 已在这对的末尾，正好是下一对的 `prev`。

例如 `1 → 2 → 3` 只有一对完整，结果为 `2 → 1 → 3`；剩下的 `3` 不动。

> [!NOTE] 接口约定
>
> 传入带头结点的无环单链表，只改链接；结点地址与载荷不变，落单的尾结点留在原位。

```c
void list_swap_pairs(ListNode *sentinel)
{
    ListNode *prev = sentinel;
    while (prev->next != NULL && prev->next->next != NULL)
    {
        ListNode *first = prev->next;
        ListNode *second = first->next;
        ListNode *rest = second->next;
        second->next = first;
        first->next = rest;
        prev->next = second;
        prev = first;
    }
}
```

每对结点只处理一次，时间 $O(n)$，辅助空间 $O(1)$。

### 一趟找倒数第 k 个结点

单链表不能从尾部往回走。若不先求表长，可以让两个指针从首项出发，一个领先另一个 $k$ 步。当领先者到达 `NULL` 时，落后者离 `NULL` 也恰好差 $k$ 步，所以它指向倒数第 $k$ 个结点。

先让领先者单独走 $k$ 步，再让两者同步前进。领先者走满前就遇到 `NULL`，说明表太短；若刚走满就到 `NULL`，则 $k=n$，落后者尚未移动，首项就是答案。

> [!NOTE] 接口约定
>
> 传入带头结点的无环单链表与整数 `k`。函数不修改链，返回借用指针；`k <= 0` 或表中不足 `k` 项时返回 `NULL`。

```c
ListNode *list_nth_from_end(ListNode *sentinel, int k)
{
    if (k <= 0)
    {
        return NULL;
    }
    ListNode *ahead = sentinel->next;
    for (int i = 0; i < k; ++i)
    {
        if (ahead == NULL)
        {
            return NULL;
        }
        ahead = ahead->next;
    }
    ListNode *behind = sentinel->next;
    while (ahead != NULL)
    {
        ahead = ahead->next;
        behind = behind->next;
    }
    return behind;
}
```

两个指针都只向前走，时间 $O(n)$，辅助空间 $O(1)$。

### 中点

从数组两端读数很容易，但单链表只能沿 `next` 前进。若要先用到最后一项、再用倒数第二项，可以把后半段拆开并反转。这样，原来的倒序就变成新链的正向遍历顺序。

#### 找中点、反转后半段

要把链表从中间断成两段，需要找到前半段的末项。偶数长度时取靠前的中点，两段一样长；奇数长度时取唯一的中点，前段多一项。

在 `1 → 2 → 3 → 4` 上，从 `1` 同时出发，慢指针走到 `2`，快指针走到 `3`。如果再走一轮，快指针会到 `NULL`，慢指针就会落在靠后的 `3`。所以只有快指针还能走两步并落在数据结点上时，才让两者继续。在 `1 → 2 → 3 → 4 → 5` 上，快指针能再走到 `5`，慢指针也刚好到唯一中点 `3`。

> [!NOTE] 接口约定
>
> 传入带头结点的无环单链表，不修改链；空表返回 `NULL`，非空表返回中点的借用指针。

```c
ListNode *list_middle_first(ListNode *sentinel)
{
    ListNode *slow = sentinel->next;
    ListNode *fast = sentinel->next;
    while (fast != NULL && fast->next != NULL && fast->next->next != NULL)
    {
        slow = slow->next;
        fast = fast->next->next;
    }
    return slow;
}
```

找到中点后，先保存它的后继，再在这里断开链表。后半段用前文的单链表就地逆置：每步先保存原来的后继，再把当前结点指向已经反转的部分。例如 `4 → 5 → NULL` 先得到 `4 → NULL`，再把 `5` 接到 `4` 前面，得到 `5 → 4 → NULL`。

两种操作都用一个临时头结点 `back` 保存拆下来的后半段。这样可以直接复用前面的 `list_reverse`；临时头结点只负责保存入口，不会接入结果链。

```c
static void list_split_reverse_back(ListNode *middle, ListNode *back)
{
    back->next = middle->next;
    middle->next = NULL;
    list_reverse(back);
}
```

#### 最大孪生和

在非空偶数长度的表中，第 $i$ 个结点与第 $n-i+1$ 个结点配对。反转后半段后，从两个段首同步扫描，就能依次读出这些配对。例如 `-8 → -3 → -2 → -4` 拆成 `-8 → -3` 和 `-2 → -4`，后段反转成 `-4 → -2`。第一对的和为 $-12$，第二对为 $-5$，最大值是 $-5$。初始最大值不能设为 `0`，否则这两对的和都没有机会成为结果。

> [!NOTE] 接口约定与边界
>
> `list_max_twin_sum` 接收带头结点的无环单链表。表为空、长度为奇数或任一对的和不能用 `int` 表示时，返回 `false`，不写 `*sum`。成功时将最大孪生和写入 `*sum`；`sum` 不得指向表内的存储。函数会暂时拆链和反转，但无论成功还是失败，返回前都恢复原链。

两段一起往前走；若后段走完而前段还剩一项，说明原表长度为奇数。加法前先检查范围；即使中途遇到溢出，也先把后半段反转回来、接回原处，再返回失败。代码用 `INT_MIN` 作最大值的初始下界，因此第一对的和即使是负数，也不会被 `0` 盖过去。

```c
#include <limits.h>

bool list_max_twin_sum(ListNode *sentinel, int *sum)
{
    ListNode *middle = list_middle_first(sentinel);
    if (middle == NULL || middle->next == NULL)
    {
        return false;
    }

    ListNode back = {0};
    list_split_reverse_back(middle, &back);
    const ListNode *left = sentinel->next;
    const ListNode *right = back.next;
    int best = INT_MIN;
    bool fits = true;
    while (right != NULL)
    {
        int a = left->value;
        int b = right->value;
        if ((b > 0 && a > INT_MAX - b) || (b < 0 && a < INT_MIN - b))
        {
            fits = false;
            break;
        }
        int pair = a + b;
        if (pair > best)
        {
            best = pair;
        }
        left = left->next;
        right = right->next;
    }

    list_reverse(&back);
    middle->next = back.next;
    if (!fits || left != NULL)
    {
        return false;
    }
    *sum = best;
    return true;
}
```

#### 首尾交替重排

所求的次序是 $(a_1,a_n,a_2,a_{n-1},\ldots)$。反转后半段后，前段从首项开始提供结点，后段从原尾项开始提供结点，不需要再回到原链中寻找倒数位置。

![链表重排的三步：中分、反转后半、交替合并](./data-structure-02-linear-list/reorder.png)

以 `1 → 2 → 3 → 4 → 5` 为例，先断成 `1 → 2 → 3` 和 `4 → 5`，再把后段反转为 `5 → 4`。第一次把 `5` 插到 `1` 后面，结果暂为 `1 → 5 → 2 → 3`，后段还剩 `4`。第二次把 `4` 插到 `2` 后面，得到 `1 → 5 → 2 → 4 → 3`。后段此时已经耗尽，正中的 `3` 自然留在末尾。两段同长时也以后段耗尽为结束条件。

每次改链之前先保存两段各自的后继，才能继续处理剩余结点。中分后先切断前段原有的尾链接，防止在穿插过程中把结点接成环。

> [!NOTE] 接口约定与边界
>
> `list_reorder_ends` 接收带头结点的无环单链表。空表和单结点表原样返回。函数只重接原结点，不分配、不释放、不改载荷；结点地址和所有权不变。

每轮把后段的一项接到当前前段结点后，再沿刚才保存的两个后继继续。前半段不会比后半段短，所以只需检查后半段还有没有结点。

```c
void list_reorder_ends(ListNode *sentinel)
{
    ListNode *middle = list_middle_first(sentinel);
    if (middle == NULL || middle->next == NULL)
    {
        return;
    }

    ListNode back = {0};
    list_split_reverse_back(middle, &back);
    ListNode *left = sentinel->next;
    ListNode *right = back.next;
    while (right != NULL)
    {
        ListNode *left_next = left->next;
        ListNode *right_next = right->next;
        left->next = right;
        right->next = left_next;
        left = left_next;
        right = right_next;
    }
}
```

#### 复杂度分析

找中点、反转和同步扫描或穿插各只需线性时间。两题都可在 $O(n)$ 时间、$O(1)$ 辅助空间内完成；最大孪生和即使最后要恢复链表，复杂度也不变。

### 两个有序单链表归并

#### 算法思想

两表都按值非降序时，当前最小的未处理项一定在两表表首之一，取较小者尾插到结果即可；值相等时取前者，结果才是稳定的。以 `1 → 4 → 6` 与 `2 → 4 → 5` 为例，依次取 `1`、`2`、`4`（前者）、`4`（后者）、`5`、`6`。栈上的临时头结点让「结果为空」不必特判，最后把整条结果链交给 `dest`。

> [!NOTE] 接口约定与所有权
>
> 两表都须按值非降序，`dest` 与 `source` 必须是不同的头结点，且两表不得共用任何结点，包括尾段。这是破坏式归并：`source` 的数据结点全部转归 `dest`，`source` 变成空表；不分配也不释放，两个头结点都保留，结点地址不变。

#### 代码实现

```c
void list_merge_sorted(ListNode *dest, ListNode *source)
{
    ListNode local = {0};
    ListNode *tail = &local;
    ListNode *a = dest->next;
    ListNode *b = source->next;
    while (a != NULL && b != NULL)
    {
        if (a->value <= b->value)
        {
            tail->next = a;
            a = a->next;
        }
        else
        {
            tail->next = b;
            b = b->next;
        }
        tail = tail->next;
    }
    tail->next = a != NULL ? a : b;
    dest->next = local.next;
    source->next = NULL;
}
```

#### 复杂度分析

每个结点只接一次链，时间 $O(m+n)$，辅助空间 $O(1)$（临时头结点在栈上）。

### 一元多项式

多项式

$$
P(x)=\sum_{i=0}^n a_i x^i
$$

可以存成以指数为下标的系数表。指数密集时这样的表示紧凑，给出指数即可直接取系数。然而，$2+x^{1000}$ 只有两项，若用数组，仍要为大量零系数留位置。

稀疏时可以改用链表：每个结点存非零系数、非负指数与后继，按指数 **严格递增** 排列，同一指数至多存一项。于是 $2+x^{1000}$ 只需两个数据结点；零多项式没有非零项，用空表表示。

#### 算法思想

前一节按值归并有序链表。多项式也可以这样做，只是比较的键换成了指数，而且同指数的项要相加。要把 $B$ 并入 $A$，分别指向两表当前的未处理项，并用一个前驱记录 $A$ 中已处理部分的尾部。由于两表都按指数递增，当前指数较小的一项不可能在另一表后续找到同类项，可以直接保留。若指数相同，两项只能合并成一项，或者相互抵消。

1. $A$ 的当前指数较小：保留当前 $A$ 项，推进结果尾部和 $A$ 的指针。
2. $B$ 的当前指数较小：把当前 $B$ 项摘下，插在当前 $A$ 项之前，推进结果尾部和 $B$ 的指针。
3. 两个当前指数相同：把系数相加。和非零则改写 $A$ 项的系数并保留该项；和为零则摘下并释放该 $A$ 项。无论哪种情况，都摘下并释放已合并的 $B$ 项，两表都推进到下一未处理项。若两项抵消，结果尾部不前移。
4. 一表用尽时，另一表剩余部分已经有序。若剩的是 $A$，无需改变剩余链接；若剩的是 $B$，把剩下的整段接进 $A$。

例如，取 $A=2+3x^2+4x^4$，$B=5x-3x^2+x^5$。先保留指数为 $0$ 的 $2$，再接入指数为 $1$ 的 $5x$。指数 $2$ 的两项抵消，两个结点都释放。随后保留 $4x^4$，最后把 $B$ 剩下的 $x^5$ 接到末尾。结果为 $2+5x+4x^4+x^5$。

![多项式链表合并示意：A 接入 B 的 5x，两项 x² 抵消，最后将 B 剩下的 x⁵ 接到 A 尾部，B 变为空表](./data-structure-02-linear-list/polynomial-merge.png)

图中最左边的 `A`、`B` 是头结点，不是多项式的项。高亮的 $5x$ 和 $x^5$ 是从 $B$ 转接到 $A$ 的原结点，不是新建的；虚框中的两个二次项则在相加抵消后被释放。中间一组特意画出只剩一项的 $B$：此时 $A$ 的未处理项 $4x^4$ 已经在原位，接下来只需把 $B$ 的剩余链挂到它后面。

> [!NOTE] 接口约定与所有权
>
> `polynomial_add` 实现 **破坏式相加**：`dest`、`source` 是两个不同的头结点，两条无环链各自独占可用 `free` 释放的数据结点，且互不重叠。每条链按指数严格递增，只保存非零系数；同指数的系数和必须能用 `int` 表示。
>
> 完成后结果归 `dest`，`source` 为空，两个头结点都保留。空输入和全抵消按同一规则处理；已释放结点的借用指针失效。`polynomial_clear` 释放数据结点，保留头结点供再次使用。
>
> 如果两张输入表都必须保留，就应另建结果链，不得转移或释放输入结点。浮点实现应事先约定如何判定零。

#### 代码实现

`prev` 指向结果中已处理部分的末尾，它的后继就是 $A$ 的当前项；`b` 指向从 $B$ 取下、还未处理的链。抵消发生时，`prev` 只需跳过被删除的 $A$ 项，不前移，因为这次没有留下新的一项。

```c
typedef struct PolynomialTerm
{
    int coefficient;
    int exponent;
    struct PolynomialTerm *next;
} PolynomialTerm;

void polynomial_add(PolynomialTerm *dest, PolynomialTerm *source)
{
    PolynomialTerm *prev = dest;
    PolynomialTerm *b = source->next;
    source->next = NULL;

    while (prev->next != NULL && b != NULL)
    {
        PolynomialTerm *a = prev->next;
        if (a->exponent < b->exponent)
        {
            prev = a;
        }
        else if (a->exponent > b->exponent)
        {
            PolynomialTerm *next = b->next;
            b->next = a;
            prev->next = b;
            prev = b;
            b = next;
        }
        else
        {
            int sum = a->coefficient + b->coefficient;
            PolynomialTerm *next = b->next;
            free(b);
            b = next;
            if (sum == 0)
            {
                prev->next = a->next;
                free(a);
            }
            else
            {
                a->coefficient = sum;
                prev = a;
            }
        }
    }

    if (b != NULL)
    {
        prev->next = b;
    }
}

void polynomial_clear(PolynomialTerm *sentinel)
{
    PolynomialTerm *term = sentinel->next;
    while (term != NULL)
    {
        PolynomialTerm *next = term->next;
        free(term);
        term = next;
    }
    sentinel->next = NULL;
}
```

#### 复杂度分析

每轮比较至少处理一项，含定位时间为 $O(m+n)$，其中 $m,n$ 是两表输入的非零项数。破坏式实现只需维护少量指针，额外空间 $O(1)$。
