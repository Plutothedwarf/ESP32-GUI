import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import axios from 'axios'
import ReactECharts from 'echarts-for-react'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../components/Toast'
import UserMenu from '../components/UserMenu'
import './SessionsPage.css'

// Muscle group colors matching the anatomy diagram
const muscleColors = {
  upper_traps: { color: '#4A90D9', bg: 'rgba(74, 144, 217, 0.15)' },
  lower_traps: { color: '#5BC0EB', bg: 'rgba(91, 192, 235, 0.15)' },
  rhomboids: { color: '#44CF6C', bg: 'rgba(68, 207, 108, 0.15)' },
  rear_deltoids: { color: '#E63946', bg: 'rgba(230, 57, 70, 0.15)' },
  upper_lats: { color: '#F4A261', bg: 'rgba(244, 162, 97, 0.15)' },
  lower_lats: { color: '#E9C46A', bg: 'rgba(233, 196, 106, 0.15)' }
}

const formatMuscleName = (key) => {
  if (!key) return 'Unknown'
  return key.split('_').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ')
}

function SessionsPage() {
  const [sessions, setSessions] = useState([])
  const [loading, setLoading] = useState(true)
  const [selectedSession, setSelectedSession] = useState(null)
  const [downloadingId, setDownloadingId] = useState(null)
  const [refreshing, setRefreshing] = useState(false)
  
  const { user } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()

  useEffect(() => {
    fetchSessions()
  }, [])

  const fetchSessions = async (showRefreshToast = false) => {
    if (showRefreshToast) setRefreshing(true)
    try {
      console.log('Fetching sessions...')
      const response = await axios.get('/api/sessions')
      console.log('Sessions fetched:', response.data)
      setSessions(response.data)
      if (showRefreshToast) toast.success('Sessions refreshed')
    } catch (err) {
      console.error('Failed to fetch sessions:', err.response?.data || err.message)
      toast.error('Failed to load sessions')
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }

  const downloadSession = async (sessionId, sessionName) => {
    setDownloadingId(sessionId)
    try {
      const response = await axios.get(`/api/sessions/${sessionId}/download`, {
        responseType: 'blob'
      })
      
      // Generate meaningful filename from session name
      const date = new Date()
      const dateStr = sessionName 
        ? sessionName.replace(/[^a-zA-Z0-9]/g, '_').replace(/_+/g, '_')
        : `Session_${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`
      
      const url = window.URL.createObjectURL(new Blob([response.data]))
      const link = document.createElement('a')
      link.href = url
      link.setAttribute('download', `${dateStr}.pdf`)
      document.body.appendChild(link)
      link.click()
      link.remove()
      window.URL.revokeObjectURL(url)
      
      toast.success('PDF downloaded successfully!')
    } catch (err) {
      console.error('Download error:', err)
      toast.error('Failed to download PDF')
    } finally {
      setDownloadingId(null)
    }
  }

  const formatDuration = (seconds) => {
    if (!seconds) return 'N/A'
    const mins = Math.floor(seconds / 60)
    const secs = Math.floor(seconds % 60)
    return `${mins}m ${secs}s`
  }

  const getChartOption = (session) => {
    if (!session.readings || session.readings.length === 0) {
      return null
    }

    const times = session.readings.map(r => 
      new Date(r.timestamp).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
    )
    const strains = session.readings.map(r => r.strain)
    const pressures = session.readings.map(r => r.pressure)

    return {
      backgroundColor: 'transparent',
      tooltip: {
        trigger: 'axis',
        backgroundColor: 'rgba(17, 17, 17, 0.95)',
        borderColor: '#333',
        textStyle: { color: '#fff', fontSize: 12 }
      },
      legend: {
        data: ['Strain', 'Pressure'],
        textStyle: { color: '#888', fontSize: 11 },
        top: 0
      },
      grid: {
        top: 40, right: 20, bottom: 30, left: 50
      },
      xAxis: {
        type: 'category',
        data: times,
        axisLine: { lineStyle: { color: '#333' } },
        axisLabel: { color: '#888', fontSize: 10 }
      },
      yAxis: {
        type: 'value',
        max: 100,
        axisLine: { lineStyle: { color: '#333' } },
        axisLabel: { color: '#888', fontSize: 10 },
        splitLine: { lineStyle: { color: '#222' } }
      },
      series: [
        {
          name: 'Strain',
          type: 'line',
          data: strains,
          smooth: true,
          lineStyle: { color: '#4A90D9', width: 2 },
          itemStyle: { color: '#4A90D9' },
          areaStyle: { color: 'rgba(74, 144, 217, 0.1)' }
        },
        {
          name: 'Pressure',
          type: 'line',
          data: pressures,
          smooth: true,
          lineStyle: { color: '#E63946', width: 2 },
          itemStyle: { color: '#E63946' },
          areaStyle: { color: 'rgba(230, 57, 70, 0.1)' }
        }
      ]
    }
  }

  return (
    <div className="sessions-page">
      <header className="sessions-header">
        <div className="header-left">
          <button className="back-btn" onClick={() => navigate('/')}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M19 12H5M12 19l-7-7 7-7"/>
            </svg>
          </button>
          <div className="header-title">
            <h1>Previous Sessions</h1>
            <p className="header-subtitle">View and download your measurement history</p>
          </div>
        </div>
        <div className="header-right">
          <button 
            className="refresh-btn" 
            onClick={() => fetchSessions(true)}
            disabled={refreshing}
            title="Refresh sessions"
          >
            {refreshing ? (
              <span className="loading-spinner small"></span>
            ) : (
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M23 4v6h-6"/>
                <path d="M1 20v-6h6"/>
                <path d="M3.51 9a9 9 0 0114.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0020.49 15"/>
              </svg>
            )}
          </button>
          <UserMenu />
        </div>
      </header>

      <main className="sessions-content">
        {loading ? (
          <div className="loading-state">
            <span className="loading-spinner large"></span>
            <p>Loading sessions...</p>
          </div>
        ) : sessions.length === 0 ? (
          <div className="empty-state">
            <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
              <path d="M12 8v4l3 3"/>
              <circle cx="12" cy="12" r="10"/>
            </svg>
            <h3>No Sessions Yet</h3>
            <p>Start a new measurement session to see your history here.</p>
            <button className="primary-btn" onClick={() => navigate('/')}>
              Start Measuring
            </button>
          </div>
        ) : (
          <>
            <div className="sessions-info-bar">
              <span className="info-icon">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="12" cy="12" r="10"/>
                  <path d="M12 16v-4M12 8h.01"/>
                </svg>
              </span>
              <span>Your recorded sessions are saved and available anytime, even when the sensor is disconnected.</span>
            </div>
            <div className="sessions-grid">
            {sessions.map(session => (
              <div 
                key={session._id} 
                className={`session-card ${selectedSession === session._id ? 'expanded' : ''}`}
              >
                <div className="session-main" onClick={() => setSelectedSession(
                  selectedSession === session._id ? null : session._id
                )}>
                  <div className="session-info">
                    <h3>{session.name}</h3>
                    <div className="session-meta">
                      <span className="meta-item">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <path d="M12 8v4l3 3"/>
                          <circle cx="12" cy="12" r="10"/>
                        </svg>
                        {formatDuration(session.stats?.duration)}
                      </span>
                      <span className="meta-item">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <path d="M22 12h-4l-3 9L9 3l-3 9H2"/>
                        </svg>
                        {session.stats?.totalReadings || 0} readings
                      </span>
                      <span 
                        className="meta-item muscle-tag"
                        style={{
                          color: muscleColors[session.muscleGroup]?.color || '#888',
                          backgroundColor: muscleColors[session.muscleGroup]?.bg || 'rgba(136, 136, 136, 0.15)'
                        }}
                      >{formatMuscleName(session.muscleGroup)}</span>
                    </div>
                  </div>
                  <div className="session-actions">
                    <button 
                      className="download-btn"
                      onClick={(e) => { e.stopPropagation(); downloadSession(session._id, session.name); }}
                      disabled={downloadingId === session._id}
                    >
                      {downloadingId === session._id ? (
                        <span className="loading-spinner small"></span>
                      ) : (
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/>
                          <polyline points="7 10 12 15 17 10"/>
                          <line x1="12" y1="15" x2="12" y2="3"/>
                        </svg>
                      )}
                    </button>
                    <svg 
                      className={`expand-icon ${selectedSession === session._id ? 'rotated' : ''}`}
                      width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
                    >
                      <polyline points="6 9 12 15 18 9"/>
                    </svg>
                  </div>
                </div>

                {selectedSession === session._id && (
                  <div className="session-details">
                    <div className="details-grid">
                      <div className="detail-card">
                        <span className="detail-label">User</span>
                        <span className="detail-value">{user?.name}</span>
                        <span className="detail-sub">{user?.email}</span>
                      </div>
                      <div className="detail-card">
                        <span className="detail-label">Start Time</span>
                        <span className="detail-value">
                          {new Date(session.startTime).toLocaleTimeString('en-US', { 
                            hour: '2-digit', minute: '2-digit' 
                          })}
                        </span>
                        <span className="detail-sub">
                          {new Date(session.startTime).toLocaleDateString('en-US', { 
                            day: 'numeric', month: 'short', year: 'numeric' 
                          })}
                        </span>
                      </div>
                      <div className="detail-card">
                        <span className="detail-label">Avg Strain</span>
                        <span className="detail-value highlight-blue">
                          {session.stats?.avgStrain?.toFixed(1) || '—'}%
                        </span>
                        <span className="detail-sub">
                          Min: {session.stats?.minStrain?.toFixed(1) || '—'}% / 
                          Max: {session.stats?.maxStrain?.toFixed(1) || '—'}%
                        </span>
                      </div>
                      <div className="detail-card">
                        <span className="detail-label">Avg Pressure</span>
                        <span className="detail-value highlight-red">
                          {session.stats?.avgPressure?.toFixed(1) || '—'}%
                        </span>
                        <span className="detail-sub">
                          Min: {session.stats?.minPressure?.toFixed(1) || '—'}% / 
                          Max: {session.stats?.maxPressure?.toFixed(1) || '—'}%
                        </span>
                      </div>
                    </div>

                    {session.readings && session.readings.length > 0 && (
                      <div className="session-chart">
                        <ReactECharts 
                          option={getChartOption(session)} 
                          style={{ height: '240px' }}
                        />
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))}
            </div>
          </>
        )}
      </main>
    </div>
  )
}

export default SessionsPage
