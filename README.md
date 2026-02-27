# Logical Fallacy Detector

The browser extension reads the text on any page you're browsing and uses Llama 3.3 70B (via Groq) to identify logical fallacies in real time. Detected fallacies are highlighted directly on the page with color-coded severity markers and the sidebar lists every finding with the exact quote and an explanation of why it's flawed. When you hover over any highlight on the page, a tooltip card appears explaining the fallacy without ever leaving the article.

## Process

As an editor of the esteemed publication [The Wesleyan Argus](https://wesleyanargus.com/author/sbhattachary/), I read opinion articles all of the time. The most difficult part of editing these pieces is catching all of the logical fallacies because they are often woven so deeply into an author's argument if present. I decided to build this tool as a second source to help me detect them quicker. I'm also an avid reader of the news myself, particularly opinion pieces, so I thought it might be fun to test out on articles from other newspapers as well. 

I demoed this over the past few weeks to my colleagues at the Argus and, via incorporating their feedback, have made this (mostly) final version much better than the original. I finished workshopping most of it so it works fairly well now (give it a try!). There are still a couple of errors / minor formatting issues, but it is more than satisfactory for its intended use case. 

Also, sorry there are no comments anywhere in the code. I honestly got lazy and did not initially create this project with the intention of adding it to my portfolio. At some point, I'm sure I'll add them.

## Installation
1. Download the extension:
```
# click the green "Code" button above
# select "Download ZIP" and unzip the folder
```
2. Get a free Groq API key:
```
# sign up at the link below (it's free!)
https://console.groq.com
```
3. Load the extension:
```
# open chrome and go to chrome://extensions
# enable Developer mode
# click "Load unpacked" and select the extension folder
```
4. Add your API key in the extension popup
5. Navigate to any article or page with text and click scan