import { useState } from 'react'
import { loadItems, saveItems } from './storage'
import Game from './components/Game'
import GameOver from './components/GameOver'
import './App.css'

export const CHARACTERS = [
  { id: 'astronaut', label: 'Astronaut' },
  { id: 'robot',     label: 'Robot'     },
  { id: 'fox',       label: 'Fox'       },
  { id: 'wizard',    label: 'Wizard'    },
]

function CharacterCanvas({ id, size = 64, selected }) {
  return (
    <canvas
      width={size}
      height={size}
      style={{
        borderRadius: 10,
        border: selected ? '3px solid #ffd700' : '3px solid #30363d',
        cursor: 'pointer',
        background: '#16213e',
      }}
      ref={el => { if (el) drawCharacter(el.getContext('2d'), id, size) }}
    />
  )
}

export function drawCharacter(ctx, id, size) {
  const cx = size / 2, cy = size / 2
  ctx.clearRect(0, 0, size, size)

  if (id === 'astronaut') {
    // white helmet
    ctx.fillStyle = '#dde'
    ctx.beginPath(); ctx.arc(cx, cy - 4, 20, 0, Math.PI * 2); ctx.fill()
    // visor
    ctx.fillStyle = '#4af'
    ctx.beginPath(); ctx.arc(cx, cy - 4, 12, 0, Math.PI * 2); ctx.fill()
    // suit body
    ctx.fillStyle = '#dde'
    ctx.fillRect(cx - 12, cy + 16, 24, 16)
    // suit highlight
    ctx.fillStyle = '#aab'
    ctx.fillRect(cx - 6, cy + 18, 12, 4)

  } else if (id === 'robot') {
    // body
    ctx.fillStyle = '#5b8dd9'
    ctx.fillRect(cx - 14, cy - 6, 28, 26)
    // head
    ctx.fillStyle = '#4a7bc8'
    ctx.fillRect(cx - 12, cy - 22, 24, 18)
    // eyes
    ctx.fillStyle = '#0ff'
    ctx.fillRect(cx - 8, cy - 18, 6, 6)
    ctx.fillRect(cx + 2, cy - 18, 6, 6)
    // antenna
    ctx.fillStyle = '#aac'
    ctx.fillRect(cx - 1, cy - 30, 3, 10)
    ctx.beginPath(); ctx.arc(cx, cy - 31, 4, 0, Math.PI * 2)
    ctx.fillStyle = '#0ff'; ctx.fill()

  } else if (id === 'fox') {
    // body
    ctx.fillStyle = '#e07b39'
    ctx.beginPath(); ctx.ellipse(cx, cy + 10, 14, 18, 0, 0, Math.PI * 2); ctx.fill()
    // head
    ctx.beginPath(); ctx.arc(cx, cy - 8, 14, 0, Math.PI * 2); ctx.fill()
    // ears
    ctx.beginPath()
    ctx.moveTo(cx - 14, cy - 16); ctx.lineTo(cx - 6, cy - 28); ctx.lineTo(cx - 2, cy - 16)
    ctx.fill()
    ctx.beginPath()
    ctx.moveTo(cx + 14, cy - 16); ctx.lineTo(cx + 6, cy - 28); ctx.lineTo(cx + 2, cy - 16)
    ctx.fill()
    // face
    ctx.fillStyle = '#f5c99a'
    ctx.beginPath(); ctx.ellipse(cx, cy - 6, 8, 9, 0, 0, Math.PI * 2); ctx.fill()
    // eyes
    ctx.fillStyle = '#222'
    ctx.beginPath(); ctx.arc(cx - 5, cy - 10, 2.5, 0, Math.PI * 2); ctx.fill()
    ctx.beginPath(); ctx.arc(cx + 5, cy - 10, 2.5, 0, Math.PI * 2); ctx.fill()
    // tail
    ctx.fillStyle = '#e07b39'
    ctx.beginPath(); ctx.ellipse(cx + 16, cy + 18, 7, 12, 0.6, 0, Math.PI * 2); ctx.fill()
    ctx.fillStyle = '#fff'
    ctx.beginPath(); ctx.ellipse(cx + 17, cy + 20, 4, 7, 0.6, 0, Math.PI * 2); ctx.fill()

  } else if (id === 'wizard') {
    // robe
    ctx.fillStyle = '#7b4fcf'
    ctx.beginPath()
    ctx.moveTo(cx - 16, cy + 32); ctx.lineTo(cx - 10, cy - 2); ctx.lineTo(cx + 10, cy - 2); ctx.lineTo(cx + 16, cy + 32)
    ctx.fill()
    // stars on robe
    ctx.fillStyle = '#ffd700'
    ctx.font = '10px serif'; ctx.fillText('★', cx - 10, cy + 16)
    ctx.font = '8px serif';  ctx.fillText('★', cx + 4,  cy + 26)
    // head
    ctx.fillStyle = '#f5c99a'
    ctx.beginPath(); ctx.arc(cx, cy - 10, 11, 0, Math.PI * 2); ctx.fill()
    // hat brim
    ctx.fillStyle = '#4a2080'
    ctx.fillRect(cx - 14, cy - 18, 28, 5)
    // hat cone
    ctx.fillStyle = '#5c2ea0'
    ctx.beginPath()
    ctx.moveTo(cx, cy - 40); ctx.lineTo(cx - 11, cy - 18); ctx.lineTo(cx + 11, cy - 18)
    ctx.fill()
    // hat star
    ctx.fillStyle = '#ffd700'
    ctx.font = '10px serif'; ctx.fillText('★', cx - 5, cy - 24)
    // eyes
    ctx.fillStyle = '#222'
    ctx.beginPath(); ctx.arc(cx - 4, cy - 11, 2, 0, Math.PI * 2); ctx.fill()
    ctx.beginPath(); ctx.arc(cx + 4, cy - 11, 2, 0, Math.PI * 2); ctx.fill()
  }
}

function App() {
  const [screen, setScreen] = useState('start') // 'start' | 'playing' | 'gameover'
  const [finalInventory, setFinalInventory] = useState(loadItems)
  const [selectedCharacter, setSelectedCharacter] = useState(null)

  const handleGameOver = (inventory) => {
    saveItems(inventory)
    setFinalInventory(inventory)
    setScreen('gameover')
  }

  const handleRestart = () => {
    saveItems([])
    setFinalInventory([])
    setScreen('playing')
  }

  return (
    <div className="app">
      {screen === 'start' && (
        <div className="overlay-screen">
          <h1>Catalog Runner</h1>
          <p>Collect coins and stars. Don't fall into the gaps!</p>
          <div className="legend">
            <span className="legend-coin">● Coin = 1 pt</span>
            <span className="legend-star">★ Star = 5 pts</span>
          </div>
          <p className="controls-hint">
            Press <kbd>↑</kbd> or <kbd>Space</kbd> to jump
          </p>
          <p style={{ margin: 0, fontWeight: 600 }}>Choose your character:</p>
          <div className="character-select">
            {CHARACTERS.map(c => (
              <div key={c.id} className="character-option" onClick={() => setSelectedCharacter(c.id)}>
                <CharacterCanvas id={c.id} size={64} selected={selectedCharacter === c.id} />
                <span>{c.label}</span>
              </div>
            ))}
          </div>
          <button
            disabled={!selectedCharacter}
            onClick={() => setScreen('playing')}
          >Start Game</button>
        </div>
      )}
      {screen === 'playing' && <Game onGameOver={handleGameOver} character={selectedCharacter} />}
      {screen === 'gameover' && (
        <GameOver inventory={finalInventory} onRestart={handleRestart} />
      )}
    </div>
  )
}

export default App
