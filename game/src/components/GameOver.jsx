import { findItem, getTotal, getItemCount } from '../engine'

function GameOver({ inventory, onRestart }) {

  const mushrooms = findItem(inventory, 'mushroom')
  const coins = findItem(inventory, 'coin')
  const coins2x = findItem(inventory, 'coin-2x')
  const stars = findItem(inventory, 'star')
  const stars2x = findItem(inventory, 'star-2x')
  const totalCoins = (coins ? coins.quantity : 0) + (coins2x ? coins2x.quantity : 0)
  const totalStars = (stars ? stars.quantity : 0) + (stars2x ? stars2x.quantity : 0)
  const score = getTotal(inventory)
  const totalItems = getItemCount(inventory)

  return (
    <div className="overlay-screen">
      <h2>Game Over</h2>
      <table className="stat-table">
        <tbody>
          <tr>
            <td>Mushrooms collected</td>
            <td>{mushrooms ? mushrooms.quantity : 0}</td>
          </tr>
          <tr>
            <td>Coins collected</td>
            <td>{totalCoins}</td>
          </tr>
          <tr>
            <td>Stars collected</td>
            <td>{totalStars}</td>
          </tr>
          <tr>
            <td>Total items</td>
            <td>{totalItems}</td>
          </tr>
          <tr className="stat-score">
            <td>Final score</td>
            <td>{score}</td>
          </tr>
        </tbody>
      </table>
      <p className="score-note">Stars = 5 pts · Coins = 1 pt</p>
      <button onClick={onRestart}>Play Again</button>
    </div>
  )
}

export default GameOver
