

     _______________         ______         ______        _______________             _________________________
    $               \`      $      $       $      $\     $                \ `        $                         $\
    $      ____      $ `    $      $       $      $ $    $       _____     \ \       $        _________________$ $
    $     $    \     $ $    $      $       $      $ $    $      $     \     $ \      $       $\_________________\$
    $     $    $     $ $    $      $       $      $ $    $      $     $     $ /      $       $ $
    $     $___/     / /     $      $       $      $ $    $      $____/     / /       $       $ $
    $              / /      $      $       $      $ $    $                / /        $       $ $     _____________
    $       ______/ /       $      $       $      $ $    $               / /         $       $ $    $             $\ 
    $      $\ ____\/        $      $       $      $ $    $               \ \         $       $ $    $____         $ $
    $      $ $              $      $       $      $ $    $       $\       \ \        $       $ $         $        $ $
    $      $ $              $      $_______$      $ $    $       $ \       \ \       $       $_$_________$        $ $
    $      $ $              $                     $ $    $       $ $\       \ \      $                            $ $
    $      $ $              $                     $ $    $       $ $ \       \ \     $                            $ $
    $______$ $              $_____________________$ $    $_______$ $  \_______$ $    $____________________________$ $
    \_______\$              \______________________\$    \________\$   \_______\$    \_____________________________\$


# Purg README
Welcome to the Purg VSCode Extension Repository.

This is the README for the Purg VSCode Extension. Feel free to look around.

# What is Purg?
Purg is a VSCode extension that dexterously cleans and refactors code ensuring the process of creating programmes is fun and stress-free for programmers around the world.

# Story Behind
As programmers, we tend to make an aweful amount of mess when creating programmes. And this often takes a considerable amount of time and brainpower to take care of.

However, instead of programmers having to take care of their own mess, the purg vscode extension has been created to take care of that, no matter how messy the mess is. Our chant is a simple.. If you don't like how your code looks like, ..."Just Purg It!"...

## How to Use

Open the Command Palette (`Ctrl+Shift+P`) and choose one of the Purg commands:

- **Purg: Format Current File** formats the active editor file.
- **Purg: Format Folder** formats supported files in a selected folder.
- **Purg: Preview Folder Changes** shows a diff for each proposed folder change.

Formatting changes are applied through VS Code workspace edits, so they can be reverted with Undo.

Purg requires Workspace Trust before it can access or format files.

## Implementation

This extension uses the public `formatCode` and `formatProject` APIs from
[`purg-core` 2.0.0](https://github.com/purgglobal/purg/tree/2.0.0). It does not
contain or call the former duplicated formatter implementations.

Folder previews use `formatProject(..., { dryRun: true })`; folder formatting
uses the previewed changes and applies them through VS Code's undo-aware edit API.

## For more information

* [Demo Website](https://purg.netlify.app)
* [Visual Studio Code's Markdown Support](http://code.visualstudio.com/docs/languages/markdown)
* [Markdown Syntax Reference](https://help.github.com/articles/markdown-basics/)

**With Much Love,**
**The Purg Team.**
