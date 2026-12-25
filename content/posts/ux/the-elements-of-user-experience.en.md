---
title: "The Elements of User Experience helped me see why AI-generated screens feel off"
date: "2026-08-26T00:00:00+09:00"
draft: false
tags: [UX, AI, Design, Books]
description: "Screens made with generative AI often look plausible but feel somehow off. The five planes in The Elements of User Experience (strategy, scope, structure, skeleton, and surface) helped me sort that feeling out. Here's an overview of the planes and what I thought as I read."
---

For the past few months, I've been working on a proof of concept for using generative AI in system development. I was asked to make proposals that included the UX while the system's requirements were still unsettled, and that got me studying UX design.

With generative AI, you can make a plausible-looking UI in very little time. Point it at a design system, and you have a neat-looking screen in a few minutes. But when I look at the result, I often feel that it looks plausible but is somehow off. At first glance it's nicely put together, but as I go through it piece by piece, I get stuck on questions like why this element is emphasized, or why the information is grouped this way. I came to feel that this isn't just a matter of how the UI looks, but a problem with the UX design behind it.

What helped me sort out that feeling was the idea of seeing UX as five planes, from Jesse James Garrett's *The Elements of User Experience*.

In this post, I give an overview of the five planes at the heart of the book, along with my impressions and thoughts. I read [the Japanese edition](https://book.mynavi.jp/ec/products/detail/id=129696).

## What is UX, anyway?

Before I explain the five planes, let me start with a more basic question: what is UX in the first place?

First, here's how the book treats it.
Garrett explains that UX is about how a product or service behaves and feels when people come into contact with it, rather than what goes on inside it.

ISO 9241-210:2019 defines UX as the perceptions and responses people have as a result of using, or expecting to use, a system, product, or service.[^1]

What the two have in common is that they see UX not as the product or service itself, but as the experience users have when they use it.
In other words, UX isn't only how a screen looks or how you operate the UI. It also includes what users feel, how they take things in, and how they respond as they interact with a product or service.

## What is UX design?

At the start of Chapter 2, Garrett describes UX design as a process of making sure that everything in a user's experience of a product is there on purpose, with a clear intention behind it. That means thinking through everything a user might do, and understanding what they expect at each point along the way.[^2]

The first half of that stuck with me in particular. To me, it's a definition that gets to the essence of what UX design is about.

At the same time, putting a clear intention behind every part of the experience sounds like an incredibly high bar to me.
Garrett admits as much: in a sense, it really is as big a job as it sounds.

But Garrett goes on to say that splitting the work of creating a user experience into its components makes the job as a whole easier to understand.

To me, breaking a big job into components like this has something in common with divide and conquer in software development. Instead of trying to understand a complex problem as it is, you split it into units you can handle, and that makes the whole easier to grasp. Maybe that works even for something as elusive as UX.


## Garrett's five planes

So far, I've gone over UX and UX design. Now let's look at Garrett's five planes.
They're a framework for breaking the complex work of creating a user experience into components.

From the bottom up, they are strategy, scope, structure, skeleton, and surface. The lower a plane is, the more abstract it is, and the higher you go, the closer you get to the concrete form that users come into contact with.

![The five planes of UX, stacked from strategy up to surface, from abstract to concrete](/images/posts/the-elements-of-user-experience/ux-five-planes.en.svg)
*Based on Garrett's five planes*

> [!note] "Stage" and "plane"
> The Japanese edition calls this the "five-stage model" and translates each *plane* as a "stage," as in "strategy stage." In the Japanese version of this post, I used "layer" for each *plane* instead, because "stage" could be taken to mean steps in a design process that you go through in order. In English, I use the book's own word, "plane." I come back to this point in "The five planes aren't a design process" below.

## What each plane covers

Here, I'll go over what you think about on each plane, using the book's example of an online store.

The book also goes into detail on ideas and methods for working on each plane, such as success metrics, user research, and how to write functional specifications. The aim of this post is to get the big picture of the five planes, so I'll stick to an overview of each one. If this interests you, I really recommend reading the book.

### The strategy plane

The strategy plane deals with the objectives of the people providing the product and the needs of the people using it.

For an online store, the people running it have an objective, which is to sell products, and users have a need, which is to buy them. The strategy plane is where you clarify the objectives and needs that the product is built on.

Garrett sums up what to think about on the strategy plane in two simple questions.

- What do we want from this product?
- What do our users want from it?

They're simple and easy to remember, and I personally like them.

According to the book, every decision you make while designing a user experience rests on these two, product objectives and user needs. The book adds that, even so, a surprising number of projects start before anyone has a clear grasp of the strategy underneath.

The questions themselves are simple, but when you consider that they're the basis for everything you decide later, you can see how much weight they carry.

### The scope plane

Once the product objectives and user needs have become clear on the strategy plane, you turn them into specific features and content. That's the scope plane.

The book gives the example of an online store that saves the shipping addresses you've used before, so that you can use them again for your next order. Should the product include this feature, or a different one instead? What you thought of as objectives and needs on the strategy plane becomes a concrete question here: what will the product offer?

Garrett also explains how strategy turns into scope. You take user needs and product objectives and restate them as concrete requirements: which content and which functionality the product gives its users.

As a reason for making requirements explicit, Garrett points out that they tell you what you're building and, at the same time, what you're not building.

Once you've made the objectives and needs from the strategy plane concrete enough to say what you'll offer, you can go on to the structure plane and think about how to combine those things and how you want users to use them.

### The structure plane

Even when you've decided on the features and content you need, that alone doesn't decide how users will use them or find their way through them.

In an online store, how do users get from looking for a product to buying it, and where can they go after that? Or what categories should the products be sorted into? The structure plane is where you design how the features and content you settled on as requirements relate to each other.

On the scope plane you decide what to offer, and on the structure plane you think about how to combine those things and what kind of experience they should create.

### The skeleton plane

Even when you've decided the flow of the experience and the structure of the information on the structure plane, that doesn't decide how to present them to users. The skeleton plane is where you think about how to arrange buttons, text, images, navigation, and so on.

Garrett explains this with the example of where to put buttons, photos, and text so that people remember the logo and can find the shopping cart button when they need it.

On this plane, the flow and the structure from the structure plane become a concrete layout that users can actually use and understand.

### The surface plane

By the end of the skeleton plane, you've more or less decided what goes on the screen and how it's arranged. But how it looks and feels to users is still undecided.

On the surface plane, at the very top, you use color, typography, contrast, and so on to give it a visual form that users can actually perceive. The book treats this as sensory design, and on the web it's mainly visual.

This isn't only about making things look tidy. The visuals also convey where you want users to direct their attention and what you want them to see as a group.

Through the decisions made on the scope, structure, and skeleton planes, the abstract objectives and needs from the strategy plane lead to something concrete that users actually see and touch.

## Two sides: functionality and information

So far, I've looked at the five planes vertically, from abstract to concrete. The model also has two sides: functionality and information.

Garrett notes that the web started out as a medium for handling information through hypertext, and that it also took on the role of an application as it developed. Today's web has one side that conveys information as a medium and another that provides functionality as an application, and Garrett explains that this dual nature has also led to confusion over the concepts and terms of UX design.

Garrett published the following diagram to sort out how those concepts relate. It divides the five planes into left and right, and organizes the elements on each side and the relationships between them.

![The Elements of User Experience diagram, which organizes the elements of UX design around the dual nature of the web](/images/posts/the-elements-of-user-experience/elements-of-user-experience.png)
*Source: Jesse James Garrett, ["The Elements of User Experience," 2000](http://www.jjg.net/elements/pdf/elements.pdf)*

For example, the scope plane covers functional specifications, meaning the features the product needs as software, and content requirements, meaning the text, images, and so on that it needs as information. The structure plane also splits into interaction design, which deals with how users interact with the functionality, and information architecture, which deals with how information is classified and connected.

In an online store, adding products to the cart or placing an order can be seen as functionality, while looking for products and comparing them by their prices and descriptions can be seen as information.

I found it interesting that the book explains these two sides through how the web has developed. Separating them also lets you take what looks like one continuous experience and think separately about how users take in and understand information, and how they interact with the system. I think that can help you understand UX design more deeply.

## The five planes aren't a design process

Finally, I'd like to mention one point about the five planes that's easy to misunderstand.

They're lined up in the order strategy, scope, structure, skeleton, and surface, but that doesn't make them a design process to follow in that order.

A note on the original diagram, which Garrett published in 2000, says so explicitly.

> this model does not describe a development process

The book also describes the model as a "conceptual framework" for thinking about UX problems and the means of solving them. Work on the planes overlaps in time, and working on a more concrete plane sometimes leads you to rethink a more abstract one.

Decisions on a lower plane affect what you can choose on the planes above it. If it isn't clear why you're building something, it's hard to judge what you should build. And if it isn't settled what you're building, that affects how you structure it.

In short, the five planes aren't steps in a process, but the decisions on each plane are related to one another.

## What I thought after reading the book

At the beginning, I mentioned feeling that a screen was plausible but somehow off. In the screens that were actually generated, these are the kinds of things that bothered me.

- A count such as "N items" is emphasized like an important metric, even though nobody uses it to decide anything
- The information is neatly divided into cards and sections, but I can't tell why it's grouped that way
- Explanations that users don't need for their decisions or actions are added as plausible-looking supplementary information

You can improve any of these with individual instructions such as "don't present it like this" or "this information isn't needed." But that only treated the symptoms, and I was still left with the underlying feeling that something was off.

The colors and components follow the design system, and at first glance everything is neatly put together. But when I had an LLM generate screens without giving it enough context and instructions, their structure and presentation sometimes weren't connected to the intent behind them: what we want users to do, and what we want to convey as important.

Seen through the five planes, the root of the problem was that what was on the screen wasn't connected to the decisions about strategy, scope, and structure that should support it. The five planes let me go beyond questions about the screen, such as whether this number should be emphasized or whether this information belongs here, and trace back to what we need to offer users in the first place, and to the user needs and product objectives behind it.

Does that mean you should think through strategy, scope, and structure in order before you make a screen? I don't think that's necessarily the case. The five planes aren't steps to go through in order, but a way of looking at the problems that UX design deals with.

You can also start thinking from a concrete screen made with generative AI, and work your way back to the more abstract planes by asking "what do we need to offer users in the first place?" and "what is this for?" Especially when you're thinking things through with stakeholders, looking at a concrete screen and discussing "do we need this?" or "what do we want to show as important?" can make the requirements and objectives clearer.

Make a concrete screen with generative AI, use it to rethink the more abstract planes, and then bring what became clear back to the screen. I think the five planes can serve as a guide for going back and forth between the concrete and the abstract like this, while thinking about how the decisions connect.

[^1]: [ISO 9241-210:2019](https://www.iso.org/standard/77520.html), 3.15. This is my paraphrase, not the wording of the standard.
[^2]: I read the Japanese edition (translated by Sociomedia, Mynavi Publishing, 2022). Unless otherwise noted, what this post says about the book is my own English paraphrase of that translation, not Garrett's original wording.
