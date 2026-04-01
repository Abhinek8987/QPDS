import { Node, mergeAttributes } from '@tiptap/core'
import { ReactNodeViewRenderer } from '@tiptap/react'
import LaTeXComponent from './LaTeXComponent'

export default Node.create({
  name: 'latex',

  group: 'inline',

  inline: true,

  atom: true,

  addAttributes() {
    return {
      latex: {
        default: '',
      },
      display: {
        default: false,
      },
    }
  },

  parseHTML() {
    return [
      {
        tag: 'span[data-type="latex"]',
        getAttrs: (element) => ({
          latex: element.getAttribute('data-latex'),
          display: element.getAttribute('data-display') === 'true',
        }),
      },
    ]
  },

  renderHTML({ HTMLAttributes, node }) {
    return [
      'span',
      mergeAttributes(HTMLAttributes, {
        'data-type': 'latex',
        'data-latex': node.attrs.latex,
        'data-display': node.attrs.display,
      }),
      node.attrs.latex,
    ]
  },

  addNodeView() {
    return ReactNodeViewRenderer(LaTeXComponent)
  },

  addCommands() {
    return {
      setLaTeX: (options) => ({ commands }) => {
        return commands.insertContent({
          type: this.name,
          attrs: options,
        })
      },
    }
  },
})