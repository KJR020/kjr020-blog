---
title: "Looking into deadlocks led me to dependencies and graphs"
date: "2026-09-15T00:00:00+09:00"
draft: false
tags: [Database, Deadlock, Graph]
description: "A record of how looking into deadlock detection and resolution got me thinking about wait-for graphs, DAGs, and cycles in dependencies."
---

I wanted to understand transactions better, so I was looking into various things while talking with ChatGPT.
Deadlocks came up along the way, and that left me with a question: how do you even deal with a deadlock when one happens?

This post is a log of what I learned. It follows how, while I was looking into deadlocks, things I had been thinking about separately came together through the idea of seeing dependencies as a graph.

I used AI for the research, experiments, and writing in this post.

## How are deadlocks resolved?

A deadlock in a database is a state in which multiple transactions keep waiting for each other to release the locks they hold, so none of them can proceed.

I thought I had a rough idea of the mechanism, but I didn't really know how a deadlock gets resolved once it has happened.

When I looked it up, I found that PostgreSQL has a mechanism that detects a deadlock and ends the wait by aborting one of the transactions involved and rolling it back.[^1]

That raised the next question: how does the database decide that a deadlock has happened?

## How does a database detect a deadlock?

As I kept looking into it and asking ChatGPT, I learned about a concept called the wait-for graph, which treats the waiting relationships between transactions as a directed graph. For lock waits in a database, transactions can be represented as nodes, and the relationship "waiting for the other to release a lock" can be represented as an edge.[^2]

For example, when T1 is waiting for T2 and T2 is also waiting for T1, the graph looks like this. The arrows here point from the transaction that waits to the one it waits for.

```mermaid
flowchart LR
    T1[Transaction T1] -->|waits for| T2[Transaction T2]
    T2 -->|waits for| T1
```

If you follow the arrows, you eventually come back to where you started. In the lock-wait model used here, this cycle corresponds to a deadlock.[^2]

Until then, I couldn't picture how a database determines that transactions are waiting for each other to release locks. Looking at it as a wait-for graph, I saw that a deadlock can be treated as a question of whether the waiting relationships contain a cycle.

## Isn't this similar to DAGs?

While looking into wait-for graphs, I remembered that I had once written code that handled tasks with dependencies as a DAG.

Back then, I ran a topological sort based on the dependencies between tasks and executed the tasks in parallel. I also raised an error when the dependencies contained a cycle.

With a wait-for graph, on the other hand, finding a cycle in the waiting relationships between transactions means there is a deadlock. Strictly speaking, a wait-for graph can contain cycles, so it isn't always a DAG. Still, both share the same idea: represent relationships as a directed graph and detect cycles in it.

"Deciding the order in which to run tasks" and "detecting deadlocks" used to seem like separate problems. I realized that both are problems of handling relationships represented as a directed graph, and that I can think about them within the same framework.

## Seeing it as a graph and how it's implemented

At this point, I started to wonder whether an RDBMS also manages the waiting relationships between transactions as a directed graph internally.

I had previously worked with graphs encapsulated in a library, so I assumed that if something can be modeled as a wait-for graph, a data structure representing that graph also exists internally as is.

From a little more reading, it seems that a graph can be thought of as relationships between nodes and edges, and that ways to represent it in a program include adjacency lists and adjacency matrices.[^5]

In other words, rather than there being one fixed data structure called a "graph," it seems more accurate to say that relationships seen as a graph are represented with some data structure.

So I wondered what PostgreSQL actually does, and took a look at the implementation.

PostgreSQL's documentation for developers explains deadlock detection in terms of a wait-for graph, with processes as nodes and waiting relationships as edges.[^3]

In the implementation, there was a struct called `EDGE` that represents an edge in the wait-for graph.[^4]

```c
typedef struct
{
    PGPROC *waiter;
    PGPROC *blocker;
    LOCK   *lock;
    int     pred;
    int     link;
} EDGE;
```

`waiter` and `blocker` express the waiting relationship between processes.

I'll leave out the details, but reading the implementation with help from AI left me with this impression: rather than a dedicated data structure called a wait-for graph existing as is, the waiting relationships that make up the edges are represented as structs, and those relationships are seen as a graph.

Having looked into it this far, I realized that I had been mixing up two things a little: seeing a problem as a graph, and how to represent those relationships as actual data.

There isn't a data structure of some fixed shape called a "graph" inside. Instead, it seems that data can be treated as a graph by looking at the relationships between pieces of data as nodes and edges.

## Summary

I started out with the question "What do you do when a deadlock happens?" From there, I learned about wait-for graphs and noticed what they have in common with the DAGs I had worked with before.

Until then, I had learned execution order and the waiting relationships between transactions as separate topics. Both can be seen as dependencies in a directed graph, and once I thought of a deadlock as a state in which a cycle has formed in the waiting relationships between transactions, it really clicked for me.

This may be an obvious way of thinking if you have studied computer science systematically, but for me, it felt as if pieces of knowledge I had been holding separately had connected.

I feel that looking into this has given me one more perspective for when I deal with dependencies of some kind: "this might work well as a graph."

[^1]: [PostgreSQL 18 Documentation, 13.3.4. Deadlocks](https://www.postgresql.org/docs/18/explicit-locking.html#LOCKING-DEADLOCKS)
[^2]: [Wait-for graph - Wikipedia](https://en.wikipedia.org/wiki/Wait-for_graph)
[^3]: [PostgreSQL 18.6, src/backend/storage/lmgr/README, lines 393–449](https://github.com/postgres/postgres/blob/REL_18_6/src/backend/storage/lmgr/README#L393-L449)
[^4]: [PostgreSQL 18.6, src/backend/storage/lmgr/deadlock.c, lines 37–54](https://github.com/postgres/postgres/blob/REL_18_6/src/backend/storage/lmgr/deadlock.c#L37-L54)
[^5]: [Open Data Structures - Chapter 12: Graphs](https://opendatastructures.org/newhtml/ods/latex/graphs.html)
