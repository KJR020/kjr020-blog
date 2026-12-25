---
title: "Trying topological sort with Python's graphlib"
date: "2026-10-04T00:00:00+09:00"
draft: false
tags: [Python, graphlib, Topological sort]
description: "How to put dependencies in topological order with graphlib.TopologicalSorter from Python's standard library, plus why the order isn't unique, what happens with circular dependencies, and what to consider when implementing it."
---

I once used Python's `graphlib.TopologicalSorter` in code that ran tasks with dependencies in parallel.

Back then, I looked up the APIs I needed and how to use them as I went, but I never had a chance to work through topological sort itself.

So in this post, I go back over the basic properties of topological sort and how to use `TopologicalSorter`.

There are several ways to compute a topological sort, such as Kahn's algorithm and depth-first search (DFS). I don't go into the details of the algorithms or the internals of `TopologicalSorter` here.

## What is topological sort?

Topological sort is a way to line elements up in a single sequence while keeping constraints such as "finish A before starting B."

An ordinary sort arranges elements by numeric value or by the dictionary order of strings. Topological sort works out the order from the dependencies between elements.

## What is a DAG?

A directed graph whose nodes can all be put in topological order is a DAG (directed acyclic graph).

* Directed: the edges have a direction
* Acyclic: there are no cycles, so no path leads back to where it started
* Graph: relationships are represented by nodes and the edges that connect them

As an example, take a workflow that deploys after the tests and the build have finished. Its dependencies look like this.

```mermaid
flowchart LR
    I[install dependencies] --> T[test]
    I --> B[build]
    T --> D[deploy]
    B --> D
```

This graph has the following constraints.

* The tests and the build run after the dependencies are installed
* The deployment runs after both the tests and the build have finished

Nothing says whether the tests or the build should come first, so there's more than one way to line up the nodes.

## Implementing it in Python

Python has had `TopologicalSorter` in the standard library's `graphlib` module since version 3.9.[^1]

Here, I write the dependencies above as a dictionary and get the order with `static_order()`.

```python
from graphlib import TopologicalSorter


graph = {
    "install dependencies": set(),
    "test": {"install dependencies"},
    "build": {"install dependencies"},
    "deploy": {"test", "build"},
}

sorter = TopologicalSorter(graph)
order = tuple(sorter.static_order())

print(order)
```

This is one possible output.

```text
('install dependencies', 'test', 'build', 'deploy')
```

In the dictionary you pass to `TopologicalSorter`, each key is a node, and its value is the nodes to process before it. For example, `"deploy": {"test", "build"}` means that the deployment depends on the tests and the build.


## The order isn't unique

In the example above, this order is correct too.

```text
('install dependencies', 'build', 'test', 'deploy')
```

The tests and the build don't depend on each other, so the constraints hold whichever comes first. The official documentation also explains that the order of nodes at the same level is affected by the order in which they were added to the graph.[^1]

So if you write an automated test for code like this, checking that the required ordering holds is a better fit for topological sort than comparing the whole tuple with a single correct answer.

In this example, these are the relationships to check.

- Installing the dependencies comes before the tests and the build
- The tests and the build come before the deployment

## Circular dependencies

When dependencies form a cycle, no execution order can satisfy all of them.

For example, say A waits for C, B waits for A, and C waits for B. Whichever node you start from, there's always another one that has to finish first.

```mermaid
flowchart LR
    A --> B
    B --> C
    C --> A
```

With `TopologicalSorter`, running `static_order()` on a graph like this raises `CycleError`.[^1]

```python
from graphlib import CycleError, TopologicalSorter


cyclic_graph = {
    "A": {"C"},
    "B": {"A"},
    "C": {"B"},
}

try:
    tuple(TopologicalSorter(cyclic_graph).static_order())
except CycleError:
    print("The dependencies contain a cycle")
```

If you can detect the cycle before any task runs, you avoid ending up with tasks that keep waiting for each other to finish and never start.

## Where topological sort is used

- Deciding the order of the tasks in a build or deployment
- Ordering the preprocessing and postprocessing steps in a data pipeline
- Choosing the order in which to take courses that have prerequisites
- Resolving dependencies between packages or modules

What these have in common is that not everything has a fixed order, but some things always have to come before others.

## What to consider when implementing it

`TopologicalSorter` also has `get_ready()`, which returns the nodes whose dependencies have been resolved, and `done()`, which tells the sorter that a node has been processed.

When I used it at work, I ran tasks in parallel with these methods, so my design also had to cover how many tasks to run at once and how to handle failures. This post focuses on the basic properties of topological sort and how to use `TopologicalSorter`, so I leave out the parallel execution itself.

## Summary

Topological sort is a way to line up the nodes of a DAG while respecting the dependencies in it.

In Python, you give `TopologicalSorter` a mapping from each node to the nodes to process before it, then call `static_order()` to get a topological order.

When I ran tasks with dependencies in parallel at work, I couldn't tell how long each task would take until I actually ran it, and tasks that didn't depend on each other finished in no fixed order.

You don't need to fix the order of every task. You only need to keep the ordering that's required. Going back over topological sort helped me put this property, which I had been dealing with at work, into words.

[^1]: `TopologicalSorter` was added in Python 3.9. In the input dictionary, each key is a node and its value is the set of nodes that precede it, and `static_order()` returns an iterator that yields the nodes in topological order. If it detects a cycle, it raises `CycleError`. [graphlib — Functionality to operate with graph-like structures](https://docs.python.org/3/library/graphlib.html) (checked September 2026)

## References

<https://docs.python.org/3/library/graphlib.html>
