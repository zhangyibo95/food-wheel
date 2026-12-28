const $ = selector => document.querySelector(selector)
const canvas = $('canvas'), ctx = canvas.getContext('2d')
const input = $('input'), spin = $('#spin'), dialog = $('dialog')
const key = 'food-wheel.menu.v2'
const newDish = '捆粄'
const palette = ['#ffab83','#ffdb65','#8de1c2','#ffb9cb','#9dd8ff','#cbb7ff','#bcdf83']
let menu = ['猪脚饭','沙县','蒙自源','金嘉家',newDish]
let editing = -1, busy = false, angle = 0, saved = true
try {
  const current = localStorage.getItem(key)
  const data = JSON.parse(current ?? localStorage.getItem('food-wheel.menu.v1'))
  if (Array.isArray(data) && data.length && data.every(x => typeof x === 'string' && x.trim())) {
    menu = data
    if (current === null) {
      if (!menu.some(name => name.trim() === newDish)) menu.push(newDish)
      localStorage.setItem(key, JSON.stringify(menu))
    }
  }
} catch { saved = false }

function color(i) {
  return palette[i] || `hsl(${i*137.508} 82% 78%)`
}
function food(name) {
  if (/猪脚|肉|排骨/.test(name)) return '🍖'
  if (/沙县|饺|馄饨/.test(name)) return '🥟'
  if (/蒙自源|面|粉|米线/.test(name)) return '🍜'
  if (/汉堡/.test(name)) return '🍔'
  if (/披萨/.test(name)) return '🍕'
  if (/火锅|汤/.test(name)) return '🍲'
  return '🍛'
}
function draw() {
  const n = menu.length, step = 2*Math.PI/n
  ctx.setTransform(2,0,0,2,600,600)
  ctx.clearRect(-300,-300,600,600)
  ctx.strokeStyle = ctx.fillStyle = '#24241f'
  ctx.lineWidth = 4
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  menu.forEach((name,i) => {
    const start = -Math.PI/2+i*step
    ctx.beginPath()
    if(n>1) ctx.moveTo(0,0)
    ctx.arc(0,0,297,start,start+step)
    ctx.closePath()
    ctx.fillStyle = color(i)
    ctx.fill()
    ctx.stroke()
    ctx.save()
    const mid = start+step/2
    ctx.translate(180*Math.cos(mid),180*Math.sin(mid))
    ctx.fillStyle = '#24241f'
    if(n<=6) {
      ctx.font = '72px "Segoe UI Emoji","Apple Color Emoji",sans-serif'
      ctx.fillText(food(name),0,-26)
    } else {
      ctx.rotate(mid+(Math.cos(mid)<0 ? Math.PI : 0))
    }
    const size = Math.min(36,Math.floor(830/n))
    if(size>=13) {
      ctx.font = `bold ${size}px "Microsoft YaHei",sans-serif`
      const chars = Array.from(name)
      const limit = n<=6 ? 5 : 6
      ctx.fillText(chars.length>limit ? chars.slice(0,limit-1).join('')+'…' : name,0,n<=6?44:0,n<=6?153:188)
    }
    ctx.restore()
  })
}
function render() {
  angle = 0
  canvas.style.transform = 'rotate(0deg)'
  draw()
  $('small').textContent = menu.length+' 项'
  $('ul').replaceChildren()
  menu.forEach((name,i) => {
    const row = document.createElement('li')
    row.innerHTML = '<i></i><b></b><button><svg viewBox="0 0 24 24"><path d="M4 16 17 3l4 4-13 13-5 1zM14 6l4 4"/></svg></button><button><svg viewBox="0 0 24 24"><path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7M14 10v7"/></svg></button>'
    row.querySelector('i').style.background = color(i)
    row.querySelector('b').textContent = name
    const [edit,remove] = row.querySelectorAll('button')
    edit.ariaLabel = edit.title = '编辑'+name
    remove.ariaLabel = remove.title = '删除'+name
    edit.onclick = () => {
      editing = i
      input.value = name
      $('#save').textContent = '保存'
      $('#cancel').hidden = false
      input.select()
      input.focus()
    }
    remove.disabled = menu.length===1
    remove.onclick = () => {
      if (menu.length>1 && confirm('确定删除「'+name+'」吗？')) {
        menu.splice(i,1)
        commit()
      }
    }
    $('ul').append(row)
  })
  $('#status').textContent = saved ? '每项概率相同 · 菜单自动保存在本机' : '浏览器无法保存，刷新后更改可能丢失'
}
function resetForm() {
  editing = -1
  input.value = ''
  input.setCustomValidity('')
  $('#save').textContent = '＋ 添加'
  $('#cancel').hidden = true
}
function commit() {
  try { localStorage.setItem(key,JSON.stringify(menu)); saved = true }
  catch { saved = false }
  resetForm()
  render()
}
$('#cancel').onclick = resetForm
input.oninput = () => input.setCustomValidity('')
$('form').onsubmit = event => {
  event.preventDefault()
  if(busy) return
  const name = input.value.trim()
  if(!name || menu.some((x,i)=>x===name && i!==editing)) {
    input.setCustomValidity(name?'菜单里已经有这一项了':'请输入美食名称')
    input.reportValidity()
    return
  }
  const adding = editing===-1
  if(adding) menu.push(name)
  else menu[editing] = name
  commit()
  if(adding) $('ul').scrollTop = $('ul').scrollHeight
  input.focus()
}
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
async function roll() {
  if(busy) return
  busy = true
  $('.panel').inert = true
  spin.disabled = true
  $('#spin span').textContent = '转动中…'
  const index = Math.floor(Math.random()*menu.length)
  const target = 360-(index+0.5)*360/menu.length
  const end = angle+1800+(target-angle+360)%360
  const animation = canvas.animate([{transform:`rotate(${angle}deg)`},{transform:`rotate(${end}deg)`}],
    {duration:reduced.matches?0:3600,easing:'cubic-bezier(.18,.68,.15,1)'})
  await animation.finished
  angle = target
  canvas.style.transform = `rotate(${angle}deg)`
  $('.panel').inert = false
  spin.disabled = busy = false
  $('#spin span').textContent = '开始转动'
  $('#winner').textContent = menu[index]
  dialog.showModal()
  if(!reduced.matches) for(let i=0;i<42;i++) {
    const piece = document.createElement('span')
    piece.className = 'confetti'
    piece.style.cssText = `background:${color(i%7)};left:${Math.random()*100}vw;animation-delay:${Math.random()*.5}s`
    piece.onanimationend = () => piece.remove()
    dialog.append(piece)
  }
}
spin.onclick = roll
$('#done').onclick = () => dialog.close()
$('#again').onclick = () => { dialog.close(); roll() }
dialog.onclose = () => dialog.querySelectorAll('.confetti').forEach(el=>el.remove())
render()
