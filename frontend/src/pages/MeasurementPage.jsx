import { useState, useEffect, useRef } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import ReactECharts from 'echarts-for-react'
import { io } from 'socket.io-client'
import axios from 'axios'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../components/Toast'
import UserMenu from '../components/UserMenu'
import './MeasurementPage.css'

const muscleGroups = {
  upper_traps: { name: 'Upper Traps', description: 'Trapezius (Upper)', color: '#4A90D9', colorLight: '#6BA8E5' },
  lower_traps: { name: 'Lower Traps', description: 'Trapezius (Lower)', color: '#5BC0EB', colorLight: '#7DD0F0' },
  rhomboids: { name: 'Rhomboids', description: 'Rhomboid Major & Minor', color: '#44CF6C', colorLight: '#66DA86' },
  rear_deltoids: { name: 'Rear Deltoids', description: 'Posterior Deltoid', color: '#E63946', colorLight: '#ED6B75' },
  upper_lats: { name: 'Upper Lats', description: 'Latissimus Dorsi (Upper)', color: '#F4A261', colorLight: '#F7B984' },
  lower_lats: { name: 'Lower Lats', description: 'Latissimus Dorsi (Lower)', color: '#E9C46A', colorLight: '#EED28C' }
}

function MeasurementPage() {
  const { muscleGroup } = useParams()
  const navigate = useNavigate()
  const muscle = muscleGroups[muscleGroup] || { name: 'Unknown', description: '' }
  
  const { user } = useAuth()
  const toast = useToast()
  
  const [currentStrain, setCurrentStrain] = useState(0)
  const [currentPressure, setCurrentPressure] = useState(0)
  const [graphData, setGraphData] = useState([])
  const [stats, setStats] = useState({
    minStrain: 0,
    maxStrain: 0,
    avgStrain: 0
  })
  const [activeSession, setActiveSession] = useState(null)
  const [isStartingSession, setIsStartingSession] = useState(false)
  
  const socketRef = useRef(null)
  // const testIntervalRef = useRef(null) // REMOVED: No longer using test data

  useEffect(() => {
    // Set muscle group on server for incoming ESP32 data
    const setServerMuscleGroup = async () => {
      try {
        await axios.post('/api/muscle-group', { muscleGroup })
        console.log('Muscle group set on server:', muscleGroup)
      } catch (err) {
        console.error('Failed to set muscle group on server:', err)
      }
    }
    setServerMuscleGroup()

    // Connect to socket
    socketRef.current = io('http://localhost:5000')
    
    // Only receive and display data when server sends it (only during active session)
    socketRef.current.on('sensorData', (data) => {
      if (data.muscleGroup === muscleGroup) {
        setCurrentStrain(data.strain)
        setCurrentPressure(data.pressure)
        setGraphData(prev => {
          const newData = [...prev, { strain: data.strain, resistanceChange: data.resistanceChange }]
          return newData.slice(-50) // Keep last 50 points
        })
        // Note: Server automatically adds readings to session, no need to call API here
      }
    })

    // Check for active session on page load
    checkActiveSession()

    return () => {
      if (socketRef.current) {
        socketRef.current.disconnect()
      }
    }
  }, [muscleGroup])

  useEffect(() => {
    // Update stats when graph data changes
    if (graphData.length > 0) {
      const strains = graphData.map(d => d.strain)
      setStats({
        minStrain: Math.min(...strains).toFixed(2),
        maxStrain: Math.max(...strains).toFixed(2),
        avgStrain: (strains.reduce((a, b) => a + b, 0) / strains.length).toFixed(2)
      })
    }
  }, [graphData])

  // REMOVED: loadHistoricalData and loadStats - only show data from current session
  // const loadHistoricalData = async () => {
  //   try {
  //     const response = await axios.get(`/api/sensor-data/${muscleGroup}`)
  //     const data = response.data.map(d => ({ 
  //       strain: d.strain, 
  //       resistanceChange: d.resistanceChange 
  //     }))
  //     setGraphData(data.slice(-50))
  //   } catch (err) {
  //     console.log('No historical data available')
  //   }
  // }
  //
  // const loadStats = async () => {
  //   try {
  //     const response = await axios.get(`/api/stats/${muscleGroup}`)
  //     if (response.data) {
  //       setStats({
  //         minStrain: (response.data.minStrain || 0).toFixed(2),
  //         maxStrain: (response.data.maxStrain || 0).toFixed(2),
  //         avgStrain: (response.data.avgStrain || 0).toFixed(2)
  //       })
  //     }
  //   } catch (err) {
  //     console.log('No stats available')
  //   }
  // }

  // COMMENTED OUT: Application now relies solely on real ESP32 sensor data
  // const generateTestData = () => {
  //   const strain = parseFloat((Math.random() * 100).toFixed(2))
  //   const pressure = parseFloat((Math.random() * 100).toFixed(2))
  //   const resistance = parseFloat((1000 + Math.random() * 500).toFixed(2))
  //   const resistanceChange = parseFloat((Math.random() * 50 - 25).toFixed(2))
  //
  //   // Update local state
  //   setCurrentStrain(strain)
  //   setCurrentPressure(pressure)
  //   setGraphData(prev => {
  //     const newData = [...prev, { strain, resistanceChange }]
  //     return newData.slice(-50)
  //   })
  //
  //   // Post to backend
  //   axios.post('/api/test-data', {
  //     muscleGroup,
  //     strain,
  //     pressure,
  //     resistance,
  //     resistanceChange
  //   }).catch(err => {
  //     console.log('Backend not available for test data')
  //   })
  //
  //   // Add reading to active session if exists
  //   if (activeSession) {
  //     addReadingToSession(strain, pressure, resistance, resistanceChange)
  //   }
  // }
  //
  // const startContinuousTest = () => {
  //   if (testIntervalRef.current) {
  //     clearInterval(testIntervalRef.current)
  //     testIntervalRef.current = null
  //   } else {
  //     generateTestData()
  //     testIntervalRef.current = setInterval(generateTestData, 500)
  //   }
  // }

  const clearData = async () => {
    try {
      await axios.delete(`/api/sensor-data/${muscleGroup}`)
      setGraphData([])
      setCurrentStrain(0)
      setCurrentPressure(0)
      setStats({ minStrain: 0, maxStrain: 0, avgStrain: 0 })
    } catch (err) {
      setGraphData([])
      setCurrentStrain(0)
      setCurrentPressure(0)
      setStats({ minStrain: 0, maxStrain: 0, avgStrain: 0 })
    }
  }

  // Session management functions
  const checkActiveSession = async () => {
    try {
      const response = await axios.get('/api/sessions/active')
      if (response.data) {
        setActiveSession(response.data)
      }
    } catch (err) {
      console.log('No active session')
    }
  }

  const startNewSession = async () => {
    setIsStartingSession(true)
    try {
      // Clear display data for fresh session
      setGraphData([])
      setCurrentStrain(0)
      setCurrentPressure(0)
      setStats({ minStrain: 0, maxStrain: 0, avgStrain: 0 })
      
      const response = await axios.post('/api/sessions', { muscleGroup })
      setActiveSession(response.data.session)
      toast.success('Recording started! Sensor data will now be displayed and recorded.')
    } catch (err) {
      console.error('Session error:', err.response?.data || err.message)
      toast.error(err.response?.data?.error || 'Failed to start session')
    } finally {
      setIsStartingSession(false)
    }
  }

  const endSession = async () => {
    if (!activeSession) return
    try {
      await axios.put(`/api/sessions/${activeSession._id}/end`)
      toast.success('Recording stopped. Session saved successfully!')
      setActiveSession(null)
      // Clear display after ending session
      setGraphData([])
      setCurrentStrain(0)
      setCurrentPressure(0)
      setStats({ minStrain: 0, maxStrain: 0, avgStrain: 0 })
    } catch (err) {
      toast.error('Failed to end session')
    }
  }

  // REMOVED: Server now automatically adds readings to session
  // const addReadingToSession = async (strain, pressure, resistance, resistanceChange) => {
  //   try {
  //     await axios.post('/api/sessions/reading', { strain, pressure, resistance, resistanceChange })
  //   } catch (err) {
  //     console.log('Failed to add reading to session')
  //   }
  // }

  // Get muscle color for theming
  const muscleColor = muscle.color || '#3b82f6'
  const muscleColorLight = muscle.colorLight || '#60a5fa'

  // Gauge option for Strain - LARGER and improved
  const strainGaugeOption = {
    series: [{
      type: 'gauge',
      startAngle: 210,
      endAngle: -30,
      min: 0,
      max: 100,
      splitNumber: 10,
      radius: '88%',
      center: ['50%', '55%'],
      itemStyle: {
        color: {
          type: 'linear',
          x: 0, y: 0, x2: 1, y2: 0,
          colorStops: [
            { offset: 0, color: muscleColor },
            { offset: 1, color: muscleColorLight }
          ]
        },
        shadowColor: muscleColor,
        shadowBlur: 10
      },
      progress: {
        show: true,
        width: 12,
        roundCap: true
      },
      pointer: {
        show: true,
        length: '55%',
        width: 4,
        itemStyle: {
          color: muscleColor
        }
      },
      axisLine: {
        lineStyle: {
          width: 12,
          color: [[1, '#1f1f1f']]
        }
      },
      axisTick: {
        show: true,
        distance: -18,
        length: 4,
        lineStyle: {
          color: '#333',
          width: 1
        }
      },
      splitLine: {
        show: true,
        distance: -22,
        length: 8,
        lineStyle: {
          color: '#444',
          width: 2
        }
      },
      axisLabel: {
        distance: -32,
        color: '#666',
        fontSize: 10,
        fontWeight: '500'
      },
      anchor: {
        show: true,
        size: 10,
        itemStyle: {
          color: '#1a1a1a',
          borderColor: muscleColor,
          borderWidth: 2
        }
      },
      title: {
        show: true,
        offsetCenter: [0, '72%'],
        fontSize: 13,
        fontWeight: '500',
        color: '#888'
      },
      detail: {
        valueAnimation: true,
        fontSize: 28,
        fontWeight: '600',
        offsetCenter: [0, '40%'],
        formatter: '{value}%',
        color: '#fff'
      },
      data: [{
        value: currentStrain,
        name: 'STRAIN'
      }]
    }]
  }

  // Gauge option for Pressure - Improved
  const pressureGaugeOption = {
    series: [{
      type: 'gauge',
      startAngle: 210,
      endAngle: -30,
      min: 0,
      max: 100,
      splitNumber: 10,
      radius: '88%',
      center: ['50%', '55%'],
      itemStyle: {
        color: {
          type: 'linear',
          x: 0, y: 0, x2: 1, y2: 0,
          colorStops: [
            { offset: 0, color: '#22c55e' },
            { offset: 1, color: '#4ade80' }
          ]
        },
        shadowColor: '#22c55e',
        shadowBlur: 8
      },
      progress: {
        show: true,
        width: 10,
        roundCap: true
      },
      pointer: {
        show: true,
        length: '55%',
        width: 4,
        itemStyle: {
          color: '#22c55e'
        }
      },
      axisLine: {
        lineStyle: {
          width: 10,
          color: [[1, '#1f1f1f']]
        }
      },
      axisTick: {
        show: true,
        distance: -16,
        length: 3,
        lineStyle: {
          color: '#333',
          width: 1
        }
      },
      splitLine: {
        show: true,
        distance: -18,
        length: 6,
        lineStyle: {
          color: '#444',
          width: 2
        }
      },
      axisLabel: {
        distance: -28,
        color: '#666',
        fontSize: 9,
        fontWeight: '500'
      },
      anchor: {
        show: true,
        size: 8,
        itemStyle: {
          color: '#1a1a1a',
          borderColor: '#22c55e',
          borderWidth: 2
        }
      },
      title: {
        show: true,
        offsetCenter: [0, '72%'],
        fontSize: 11,
        fontWeight: '500',
        color: '#888'
      },
      detail: {
        valueAnimation: true,
        fontSize: 20,
        fontWeight: '600',
        offsetCenter: [0, '40%'],
        formatter: '{value}%',
        color: '#fff'
      },
      data: [{
        value: currentPressure,
        name: 'PRESSURE'
      }]
    }]
  }

  // Main chart option for Strain vs Resistance Change
  const chartOption = {
    backgroundColor: 'transparent',
    grid: {
      left: '50',
      right: '30',
      top: '30',
      bottom: '40'
    },
    xAxis: {
      type: 'category',
      name: 'Strain (%)',
      nameLocation: 'middle',
      nameGap: 25,
      nameTextStyle: {
        color: '#888',
        fontSize: 11
      },
      data: graphData.map((_, i) => i + 1),
      axisLine: {
        lineStyle: {
          color: '#222'
        }
      },
      axisTick: {
        lineStyle: {
          color: '#222'
        }
      },
      axisLabel: {
        color: '#555',
        fontSize: 10
      },
      splitLine: {
        show: false
      }
    },
    yAxis: {
      type: 'value',
      name: 'ΔR (Ω)',
      nameLocation: 'middle',
      nameGap: 35,
      nameTextStyle: {
        color: '#888',
        fontSize: 11
      },
      axisLine: {
        lineStyle: {
          color: '#222'
        }
      },
      axisTick: {
        lineStyle: {
          color: '#222'
        }
      },
      axisLabel: {
        color: '#555',
        fontSize: 10
      },
      splitLine: {
        lineStyle: {
          color: '#1a1a1a',
          type: 'dashed'
        }
      }
    },
    series: [{
      data: graphData.map(d => d.resistanceChange),
      type: 'line',
      smooth: true,
      symbol: 'none',
      lineStyle: {
        color: muscleColor,
        width: 2
      },
      areaStyle: {
        color: {
          type: 'linear',
          x: 0,
          y: 0,
          x2: 0,
          y2: 1,
          colorStops: [{
            offset: 0,
            color: muscleColor + '33'
          }, {
            offset: 1,
            color: muscleColor + '00'
          }]
        }
      }
    }],
    tooltip: {
      trigger: 'axis',
      backgroundColor: 'rgba(17, 17, 17, 0.95)',
      borderColor: '#222',
      textStyle: {
        color: '#fff',
        fontSize: 12
      },
      formatter: (params) => {
        const idx = params[0].dataIndex
        const data = graphData[idx]
        return `Strain: ${data?.strain?.toFixed(2) || 0}%<br/>ΔR: ${data?.resistanceChange?.toFixed(2) || 0}Ω`
      }
    }
  }

  return (
    <div className="measurement-page">
      <div className="measurement-nav">
        <button className="back-button" onClick={() => navigate(`/choice/${muscleGroup}`)}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M19 12H5M12 19l-7-7 7-7"/>
          </svg>
          Back
        </button>
        <UserMenu />
      </div>

      <div className="measurement-header">
        <h1>{muscle.name}</h1>
        <p className="muscle-description">Measurement Dashboard</p>
      </div>

      {/* Session Control Bar */}
      <div className="session-control-bar">
        {activeSession ? (
          <>
            <div className="session-status active">
              <span className="status-dot"></span>
              <div className="status-info">
                <span className="status-label">Recording Session</span>
                <span className="status-name">{activeSession.name}</span>
              </div>
            </div>
            <button className="session-btn end" onClick={endSession}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <rect x="6" y="6" width="12" height="12"/>
              </svg>
              End Session
            </button>
          </>
        ) : (
          <>
            <div className="session-status inactive">
              <span className="status-label">No Active Session</span>
            </div>
            <button className="session-btn start" onClick={startNewSession} disabled={isStartingSession}>
              {isStartingSession ? (
                <span className="loading-spinner small"></span>
              ) : (
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="12" cy="12" r="10"/>
                  <polygon points="10 8 16 12 10 16 10 8"/>
                </svg>
              )}
              Start New Session
            </button>
          </>
        )}
      </div>

      <div className="gauges-container">
        <div className="gauge-wrapper strain">
          <ReactECharts 
            option={strainGaugeOption} 
            style={{ width: '100%', height: '100%' }}
          />
        </div>
        <div className="gauge-wrapper pressure">
          <ReactECharts 
            option={pressureGaugeOption} 
            style={{ width: '100%', height: '100%' }}
          />
        </div>
      </div>

      <div className="stats-summary">
        <div className="stat-item">
          <span className="stat-label">Min Strain</span>
          <span className="stat-value">{stats.minStrain}%</span>
        </div>
        <div className="stat-divider"></div>
        <div className="stat-item">
          <span className="stat-label">Max Strain</span>
          <span className="stat-value">{stats.maxStrain}%</span>
        </div>
        <div className="stat-divider"></div>
        <div className="stat-item">
          <span className="stat-label">Avg Strain</span>
          <span className="stat-value">{stats.avgStrain}%</span>
        </div>
      </div>

      <div className="chart-container">
        <div className="chart-header">
          <h3>Strain vs Resistance Change</h3>
        </div>
        <ReactECharts 
          option={chartOption} 
          style={{ width: '100%', height: '280px' }}
        />
      </div>

      <div className="controls-container">
        {/* COMMENTED OUT: Test data generation buttons removed - using real ESP32 data only */}
        {/* <button className="control-button primary" onClick={generateTestData}>
          Generate Test Data
        </button>
        <button 
          className={`control-button ${testIntervalRef.current ? 'active' : ''}`} 
          onClick={startContinuousTest}
        >
          {testIntervalRef.current ? 'Stop Stream' : 'Start Stream'}
        </button> */}
        <button className="control-button danger" onClick={clearData}>
          Clear Data
        </button>
      </div>
    </div>
  )
}

export default MeasurementPage
