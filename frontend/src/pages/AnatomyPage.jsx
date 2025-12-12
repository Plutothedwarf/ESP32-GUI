import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import UserMenu from '../components/UserMenu'
import './AnatomyPage.css'

const muscleGroups = {
  upper_traps: { name: 'Upper Traps', description: 'Trapezius (Upper)', color: '#4A90D9', colorMuted: 'rgba(74, 144, 217, 0.45)' },
  lower_traps: { name: 'Lower Traps', description: 'Trapezius (Lower)', color: '#5BC0EB', colorMuted: 'rgba(91, 192, 235, 0.45)' },
  rhomboids: { name: 'Rhomboids', description: 'Rhomboid Major & Minor', color: '#44CF6C', colorMuted: 'rgba(68, 207, 108, 0.45)' },
  rear_deltoids: { name: 'Rear Deltoids', description: 'Posterior Deltoid', color: '#E63946', colorMuted: 'rgba(230, 57, 70, 0.45)' },
  upper_lats: { name: 'Upper Lats', description: 'Latissimus Dorsi (Upper)', color: '#F4A261', colorMuted: 'rgba(244, 162, 97, 0.45)' },
  lower_lats: { name: 'Lower Lats', description: 'Latissimus Dorsi (Lower)', color: '#E9C46A', colorMuted: 'rgba(233, 196, 106, 0.45)' }
}

function AnatomyPage() {
  const [hoveredMuscle, setHoveredMuscle] = useState(null)
  const navigate = useNavigate()

  const handleMuscleClick = (muscleId) => {
    navigate(`/choice/${muscleId}`)
  }

  return (
    <div className="anatomy-page">
      <UserMenu />
      <div className="anatomy-header">
        <div className="header-content">
          <h1>Piezoresistive Pressure Measurement Sensor</h1>
          <p className="team-name">Just the 6 of us</p>
          <p className="subtitle">Select a muscle group to analyze</p>
        </div>
      </div>
      
      <div className="anatomy-main">
        {/* Side Tooltip - Left positioned */}
        <div className="side-tooltip-area left">
          {hoveredMuscle && (
            <div className="muscle-tooltip" style={{ borderColor: muscleGroups[hoveredMuscle].color }}>
              <div className="tooltip-indicator" style={{ backgroundColor: muscleGroups[hoveredMuscle].color }}></div>
              <span className="tooltip-name">{muscleGroups[hoveredMuscle].name}</span>
              <span className="tooltip-desc">{muscleGroups[hoveredMuscle].description}</span>
            </div>
          )}
        </div>

        <div className="anatomy-container">
          <svg 
            viewBox="0 0 400 400" 
            className="back-anatomy"
            preserveAspectRatio="xMidYMid meet"
          >
            <defs>
              <linearGradient id="bodyGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#1a1a1a" />
                <stop offset="100%" stopColor="#0d0d0d" />
              </linearGradient>
              <filter id="glow" x="-20%" y="-20%" width="140%" height="140%">
                <feGaussianBlur stdDeviation="3" result="coloredBlur"/>
                <feMerge>
                  <feMergeNode in="coloredBlur"/>
                  <feMergeNode in="SourceGraphic"/>
                </feMerge>
              </filter>
            </defs>

            {/* Main torso silhouette - No head, no legs */}
            <path
              d="M200 20
                 C150 20 110 35 80 65
                 C55 90 45 125 50 165
                 L55 210
                 C58 240 62 270 68 300
                 L78 350
                 L92 380
                 L165 380
                 L155 350
                 C162 310 170 270 178 235
                 L188 200
                 L200 185
                 L212 200
                 L222 235
                 C230 270 238 310 245 350
                 L235 380
                 L308 380
                 L322 350
                 L332 300
                 C338 270 342 240 345 210
                 L350 165
                 C355 125 345 90 320 65
                 C290 35 250 20 200 20Z"
              fill="url(#bodyGradient)"
              stroke="#2a2a2a"
              strokeWidth="1.5"
            />

            {/* Shoulder caps - Left */}
            <ellipse cx="70" cy="85" rx="35" ry="30" fill="#0f0f0f" stroke="#252525" strokeWidth="1"/>
            {/* Shoulder caps - Right */}
            <ellipse cx="330" cy="85" rx="35" ry="30" fill="#0f0f0f" stroke="#252525" strokeWidth="1"/>

            {/* Spine line */}
            <path d="M200 35 L200 360" stroke="#151515" strokeWidth="4" fill="none" strokeLinecap="round"/>
            <path d="M200 45 L200 350" stroke="#1d1d1d" strokeWidth="1.5" fill="none" strokeDasharray="6 3"/>

            {/* === UPPER TRAPS === Spans from neck to shoulders */}
            <path
              className={`muscle-region ${hoveredMuscle === 'upper_traps' ? 'hovered' : ''}`}
              style={{ 
                fill: hoveredMuscle === 'upper_traps' ? muscleGroups.upper_traps.colorMuted : 'rgba(74, 144, 217, 0.18)',
                stroke: muscleGroups.upper_traps.color 
              }}
              d="M200 25
                 C180 28 160 35 142 48
                 L120 68
                 L105 90
                 L115 100
                 L135 85
                 L160 68
                 L180 55
                 L200 48
                 L220 55
                 L240 68
                 L265 85
                 L285 100
                 L295 90
                 L280 68
                 L258 48
                 C240 35 220 28 200 25Z"
              onClick={() => handleMuscleClick('upper_traps')}
              onMouseEnter={() => setHoveredMuscle('upper_traps')}
              onMouseLeave={() => setHoveredMuscle(null)}
            />

            {/* === REAR DELTOIDS === Left shoulder cap */}
            <path
              className={`muscle-region ${hoveredMuscle === 'rear_deltoids' ? 'hovered' : ''}`}
              style={{ 
                fill: hoveredMuscle === 'rear_deltoids' ? muscleGroups.rear_deltoids.colorMuted : 'rgba(230, 57, 70, 0.18)',
                stroke: muscleGroups.rear_deltoids.color 
              }}
              d="M115 75
                 C95 85 75 100 60 125
                 C52 142 55 158 65 168
                 L85 160
                 C90 145 100 130 115 118
                 L135 105
                 L145 95
                 L135 82
                 Z"
              onClick={() => handleMuscleClick('rear_deltoids')}
              onMouseEnter={() => setHoveredMuscle('rear_deltoids')}
              onMouseLeave={() => setHoveredMuscle(null)}
            />
            {/* === REAR DELTOIDS === Right shoulder cap */}
            <path
              className={`muscle-region ${hoveredMuscle === 'rear_deltoids' ? 'hovered' : ''}`}
              style={{ 
                fill: hoveredMuscle === 'rear_deltoids' ? muscleGroups.rear_deltoids.colorMuted : 'rgba(230, 57, 70, 0.18)',
                stroke: muscleGroups.rear_deltoids.color 
              }}
              d="M285 75
                 C305 85 325 100 340 125
                 C348 142 345 158 335 168
                 L315 160
                 C310 145 300 130 285 118
                 L265 105
                 L255 95
                 L265 82
                 Z"
              onClick={() => handleMuscleClick('rear_deltoids')}
              onMouseEnter={() => setHoveredMuscle('rear_deltoids')}
              onMouseLeave={() => setHoveredMuscle(null)}
            />

            {/* === RHOMBOIDS === Left - Between spine and scapula */}
            <path
              className={`muscle-region ${hoveredMuscle === 'rhomboids' ? 'hovered' : ''}`}
              style={{ 
                fill: hoveredMuscle === 'rhomboids' ? muscleGroups.rhomboids.colorMuted : 'rgba(68, 207, 108, 0.18)',
                stroke: muscleGroups.rhomboids.color 
              }}
              d="M195 75
                 L170 90
                 L155 115
                 L150 150
                 L155 175
                 L170 160
                 L185 130
                 L195 100
                 Z"
              onClick={() => handleMuscleClick('rhomboids')}
              onMouseEnter={() => setHoveredMuscle('rhomboids')}
              onMouseLeave={() => setHoveredMuscle(null)}
            />
            {/* === RHOMBOIDS === Right */}
            <path
              className={`muscle-region ${hoveredMuscle === 'rhomboids' ? 'hovered' : ''}`}
              style={{ 
                fill: hoveredMuscle === 'rhomboids' ? muscleGroups.rhomboids.colorMuted : 'rgba(68, 207, 108, 0.18)',
                stroke: muscleGroups.rhomboids.color 
              }}
              d="M205 75
                 L230 90
                 L245 115
                 L250 150
                 L245 175
                 L230 160
                 L215 130
                 L205 100
                 Z"
              onClick={() => handleMuscleClick('rhomboids')}
              onMouseEnter={() => setHoveredMuscle('rhomboids')}
              onMouseLeave={() => setHoveredMuscle(null)}
            />

            {/* === LOWER TRAPS === Diamond shape in center */}
            <path
              className={`muscle-region ${hoveredMuscle === 'lower_traps' ? 'hovered' : ''}`}
              style={{ 
                fill: hoveredMuscle === 'lower_traps' ? muscleGroups.lower_traps.colorMuted : 'rgba(91, 192, 235, 0.18)',
                stroke: muscleGroups.lower_traps.color 
              }}
              d="M200 95
                 L170 120
                 L155 160
                 L160 200
                 L175 220
                 L190 190
                 L200 160
                 L210 190
                 L225 220
                 L240 200
                 L245 160
                 L230 120
                 Z"
              onClick={() => handleMuscleClick('lower_traps')}
              onMouseEnter={() => setHoveredMuscle('lower_traps')}
              onMouseLeave={() => setHoveredMuscle(null)}
            />

            {/* === UPPER LATS === Left wing */}
            <path
              className={`muscle-region ${hoveredMuscle === 'upper_lats' ? 'hovered' : ''}`}
              style={{ 
                fill: hoveredMuscle === 'upper_lats' ? muscleGroups.upper_lats.colorMuted : 'rgba(244, 162, 97, 0.18)',
                stroke: muscleGroups.upper_lats.color 
              }}
              d="M150 175
                 L120 195
                 L90 225
                 L72 260
                 L70 295
                 L85 300
                 L105 270
                 L130 240
                 L155 210
                 L165 185
                 Z"
              onClick={() => handleMuscleClick('upper_lats')}
              onMouseEnter={() => setHoveredMuscle('upper_lats')}
              onMouseLeave={() => setHoveredMuscle(null)}
            />
            {/* === UPPER LATS === Right wing */}
            <path
              className={`muscle-region ${hoveredMuscle === 'upper_lats' ? 'hovered' : ''}`}
              style={{ 
                fill: hoveredMuscle === 'upper_lats' ? muscleGroups.upper_lats.colorMuted : 'rgba(244, 162, 97, 0.18)',
                stroke: muscleGroups.upper_lats.color 
              }}
              d="M250 175
                 L280 195
                 L310 225
                 L328 260
                 L330 295
                 L315 300
                 L295 270
                 L270 240
                 L245 210
                 L235 185
                 Z"
              onClick={() => handleMuscleClick('upper_lats')}
              onMouseEnter={() => setHoveredMuscle('upper_lats')}
              onMouseLeave={() => setHoveredMuscle(null)}
            />

            {/* === LOWER LATS === Left extended */}
            <path
              className={`muscle-region ${hoveredMuscle === 'lower_lats' ? 'hovered' : ''}`}
              style={{ 
                fill: hoveredMuscle === 'lower_lats' ? muscleGroups.lower_lats.colorMuted : 'rgba(233, 196, 106, 0.18)',
                stroke: muscleGroups.lower_lats.color 
              }}
              d="M165 215
                 L135 250
                 L105 290
                 L88 330
                 L95 365
                 L120 355
                 L145 320
                 L170 280
                 L185 245
                 L180 220
                 Z"
              onClick={() => handleMuscleClick('lower_lats')}
              onMouseEnter={() => setHoveredMuscle('lower_lats')}
              onMouseLeave={() => setHoveredMuscle(null)}
            />
            {/* === LOWER LATS === Right extended */}
            <path
              className={`muscle-region ${hoveredMuscle === 'lower_lats' ? 'hovered' : ''}`}
              style={{ 
                fill: hoveredMuscle === 'lower_lats' ? muscleGroups.lower_lats.colorMuted : 'rgba(233, 196, 106, 0.18)',
                stroke: muscleGroups.lower_lats.color 
              }}
              d="M235 215
                 L265 250
                 L295 290
                 L312 330
                 L305 365
                 L280 355
                 L255 320
                 L230 280
                 L215 245
                 L220 220
                 Z"
              onClick={() => handleMuscleClick('lower_lats')}
              onMouseEnter={() => setHoveredMuscle('lower_lats')}
              onMouseLeave={() => setHoveredMuscle(null)}
            />
          </svg>
        </div>

        {/* Side Legend - Right positioned */}
        <div className="muscle-legend">
          <h3>MUSCLE GROUPS</h3>
          {Object.entries(muscleGroups).map(([id, info]) => (
            <div 
              key={id} 
              className={`legend-item ${hoveredMuscle === id ? 'active' : ''}`}
              onMouseEnter={() => setHoveredMuscle(id)}
              onMouseLeave={() => setHoveredMuscle(null)}
              onClick={() => handleMuscleClick(id)}
            >
              <span className="legend-dot" style={{ backgroundColor: info.color }}></span>
              <span className="legend-text">{info.name}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

export default AnatomyPage
