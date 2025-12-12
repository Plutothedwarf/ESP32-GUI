import { useParams, useNavigate } from 'react-router-dom'
import UserMenu from '../components/UserMenu'
import './ChoicePage.css'

const muscleGroups = {
  upper_traps: { name: 'Upper Traps', description: 'Trapezius (Upper)' },
  lower_traps: { name: 'Lower Traps', description: 'Trapezius (Lower)' },
  rhomboids: { name: 'Rhomboids', description: 'Rhomboid Major & Minor' },
  rear_deltoids: { name: 'Rear Deltoids', description: 'Posterior Deltoid' },
  upper_lats: { name: 'Upper Lats', description: 'Latissimus Dorsi (Upper)' },
  lower_lats: { name: 'Lower Lats', description: 'Latissimus Dorsi (Lower)' }
}

function ChoicePage() {
  const { muscleGroup } = useParams()
  const navigate = useNavigate()
  const muscle = muscleGroups[muscleGroup] || { name: 'Unknown', description: '' }

  return (
    <div className="choice-page">
      <UserMenu />
      <button className="back-button" onClick={() => navigate('/')}>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M19 12H5M12 19l-7-7 7-7"/>
        </svg>
        Back
      </button>

      <div className="choice-header">
        <h1>{muscle.name}</h1>
        <p className="muscle-description">{muscle.description}</p>
      </div>

      <div className="choice-container">
        <div 
          className="choice-card measurement"
          onClick={() => navigate(`/measurement/${muscleGroup}`)}
        >
          <div className="choice-icon measurement">
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
              <path d="M3 3v18h18"/>
              <path d="M18 9l-5 5-4-4-3 3"/>
            </svg>
          </div>
          <h2>Measurement</h2>
          <p>Monitor strain, pressure, and resistance in real-time with live sensor data visualization</p>
        </div>

        <div 
          className="choice-card exercise"
          onClick={() => navigate(`/exercise/${muscleGroup}`)}
        >
          <div className="choice-icon exercise">
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
              <rect x="3" y="5" width="18" height="14" rx="2"/>
              <path d="M10 9l5 3-5 3V9z"/>
            </svg>
          </div>
          <h2>Exercise</h2>
          <p>View targeted exercises and techniques for optimal muscle development and recovery</p>
        </div>
      </div>
    </div>
  )
}

export default ChoicePage
