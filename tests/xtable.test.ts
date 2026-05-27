import { describe, it, expect, beforeEach } from 'vitest'
import xTable from '../index.ts'

beforeEach(() => {
  document.body.innerHTML = '<div id="grid"></div>'
})

describe('xTable', () => {
  it('escapeCells escapa HTML nas celulas', () => {
    const grid = new xTable.create({
      el: '#grid',
      columns: { Nome: { dataField: 'nome' } },
    })
    grid.source([{ nome: '<script>alert(1)</script>' }])
    const cell = document.querySelector('#grid .xTable-content [name="nome"]')
    expect(cell?.innerHTML).toContain('&lt;script&gt;')
    expect(cell?.innerHTML).not.toMatch(/<script>/i)
  })

  it('html: true permite HTML na coluna', () => {
    const grid = new xTable.create({
      el: '#grid',
      columns: {
        Img: { dataField: 'img', html: true, compare: 'img', center: true },
      },
      compare: {
        img: () => '<img src="x" alt="t">',
      },
    })
    grid.source([{ img: '1' }])
    const cell = document.querySelector('#grid .xTable-content [name="img"]')
    expect(cell?.querySelector('img')).toBeTruthy()
  })

  it('filter callback retorna quantidade correta', () => {
    const grid = new xTable.create({
      el: '#grid',
      columns: { N: { dataField: 'n' } },
    })
    grid.source([{ n: 'alpha' }, { n: 'beta' }, { n: 'alphabet' }])
    let count = -1
    grid.filter('alpha', (c) => { count = c })
    expect(count).toBe(2)
  })

  it('create sem dados inicia sem quebrar', () => {
    const grid = new xTable.create({ el: '#grid' })
    expect(grid.data()).toEqual([])
  })

  it('querySourceAdd vazio encerra paginacao', () => {
    const grid = new xTable.create({
      el: '#grid',
      query: {
        execute: () => {},
      },
    })
    grid.queryOpen({})
    grid.querySourceAdd([])
    const ax = grid.getAx()
    expect(ax.queryComplete).toBe(true)
    expect(ax.controlScroll).toBe(false)
  })
})
