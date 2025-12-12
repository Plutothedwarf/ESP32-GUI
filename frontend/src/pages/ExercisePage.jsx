import { useParams, useNavigate } from 'react-router-dom'
import UserMenu from '../components/UserMenu'
import './ExercisePage.css'

const muscleInfo = {
  upper_traps: {
    name: 'Upper Traps',
    description: 'Trapezius (Upper)',
    role: 'The upper trapezius elevates the scapula, extends the neck, and assists in lateral flexion and rotation of the head. It plays a crucial role in maintaining proper posture and supporting the weight of the arms.',
    importance: 'Strong upper traps help prevent neck pain, improve posture, and enhance shoulder stability during overhead movements. They are essential for athletic performance in sports requiring powerful shoulder movements.',
    exercises: [
      { name: 'Barbell Shrugs', sets: '3-4', reps: '12-15', description: 'Hold a barbell with arms extended, elevate shoulders towards ears, hold briefly, then lower controlled.' },
      { name: 'Dumbbell Shrugs', sets: '3-4', reps: '12-15', description: 'Similar to barbell shrugs but allows for greater range of motion and independent arm movement.' },
      { name: 'Face Pulls', sets: '3', reps: '15-20', description: 'Pull rope attachment towards face with elbows high, squeezing upper back at peak contraction.' }
    ],
    videoFile: 'upper_traps.mp4'
  },
  lower_traps: {
    name: 'Lower Traps',
    description: 'Trapezius (Lower)',
    role: 'The lower trapezius depresses and retracts the scapula, rotates the scapula upward during arm elevation, and stabilizes the shoulder blade during various movements.',
    importance: 'Strong lower traps are essential for overhead pressing movements, maintaining scapular stability, and preventing shoulder impingement. They counterbalance the upper traps for proper posture.',
    exercises: [
      { name: 'Prone Y-Raises', sets: '3', reps: '12-15', description: 'Lie face down, raise arms in Y position with thumbs up, squeeze lower traps at top.' },
      { name: 'Cable Face Pulls', sets: '3', reps: '15-20', description: 'Pull cable towards face with external rotation at end, emphasizing lower trap activation.' },
      { name: 'Scapular Wall Slides', sets: '3', reps: '10-12', description: 'Back against wall, slide arms up while maintaining contact, focus on lower trap engagement.' }
    ],
    videoFile: 'lower_traps.mp4'
  },
  rhomboids: {
    name: 'Rhomboids',
    description: 'Rhomboid Major & Minor',
    role: 'The rhomboids retract and elevate the scapula while rotating it downward. They work together to pull the shoulder blades together towards the spine.',
    importance: 'Strong rhomboids are vital for maintaining good posture, preventing rounded shoulders, and supporting proper scapular mechanics during pulling movements.',
    exercises: [
      { name: 'Seated Cable Rows', sets: '3-4', reps: '10-12', description: 'Pull cable handle to lower chest, squeeze shoulder blades together, controlled return.' },
      { name: 'Bent-Over Rows', sets: '3-4', reps: '10-12', description: 'Hinge at hips, row weight to lower chest, focus on scapular retraction.' },
      { name: 'Reverse Flyes', sets: '3', reps: '12-15', description: 'Bend forward, raise arms out to sides with slight elbow bend, squeeze at top.' }
    ],
    videoFile: 'rhomboids.mp4'
  },
  rear_deltoids: {
    name: 'Rear Deltoids',
    description: 'Posterior Deltoid',
    role: 'The rear deltoids extend and externally rotate the shoulder, and assist in horizontal abduction. They work synergistically with the rotator cuff muscles.',
    importance: 'Developed rear delts create balanced shoulder development, improve posture, and reduce risk of shoulder injuries by counterbalancing the stronger anterior muscles.',
    exercises: [
      { name: 'Reverse Pec Deck', sets: '3-4', reps: '12-15', description: 'Sit facing the pad, push handles back in arc motion, squeeze rear delts at end.' },
      { name: 'Face Pulls', sets: '3-4', reps: '15-20', description: 'Pull rope to face level with external rotation, pause at peak contraction.' },
      { name: 'Bent-Over Rear Delt Raises', sets: '3', reps: '12-15', description: 'Hinge forward, raise dumbbells out to sides, maintain slight elbow bend.' }
    ],
    videoFile: 'rear_deltoids.mp4'
  },
  upper_lats: {
    name: 'Upper Lats',
    description: 'Latissimus Dorsi (Upper)',
    role: 'The upper portion of the lats assists in shoulder adduction, extension, and internal rotation. They contribute to the V-taper appearance and upper body pulling strength.',
    importance: 'Strong upper lats provide back width, improve pulling power, and enhance overall upper body aesthetics. They are crucial for sports requiring pulling movements.',
    exercises: [
      { name: 'Wide-Grip Lat Pulldowns', sets: '3-4', reps: '10-12', description: 'Pull bar to upper chest with wide grip, lean slightly back, control the negative.' },
      { name: 'Wide-Grip Pull-Ups', sets: '3-4', reps: '8-12', description: 'Grip bar wider than shoulders, pull chest to bar, full extension at bottom.' },
      { name: 'Straight-Arm Pulldowns', sets: '3', reps: '12-15', description: 'Keep arms straight, push bar down in arc, squeeze lats at bottom.' }
    ],
    videoFile: 'upper_lats.mp4'
  },
  lower_lats: {
    name: 'Lower Lats',
    description: 'Latissimus Dorsi (Lower)',
    role: 'The lower lats contribute to trunk extension, lateral flexion, and assist in breathing. They provide thickness and depth to the back development.',
    importance: 'Well-developed lower lats create back thickness, improve core stability, and enhance performance in deadlifts and rowing movements.',
    exercises: [
      { name: 'Close-Grip Lat Pulldowns', sets: '3-4', reps: '10-12', description: 'Use V-bar or close grip, pull to lower chest, emphasize stretch at top.' },
      { name: 'Single-Arm Dumbbell Rows', sets: '3-4', reps: '10-12', description: 'Row dumbbell to hip, emphasize lower lat stretch and contraction.' },
      { name: 'Meadows Rows', sets: '3', reps: '10-12', description: 'Stagger stance, row barbell end to hip, focus on lower lat engagement.' }
    ],
    videoFile: 'lower_lats.mp4'
  }
}

function ExercisePage() {
  const { muscleGroup } = useParams()
  const navigate = useNavigate()
  const muscle = muscleInfo[muscleGroup] || {
    name: 'Unknown',
    description: '',
    role: '',
    importance: '',
    exercises: [],
    videoFile: ''
  }

  return (
    <div className="exercise-page">
      <UserMenu />
      <button className="back-button" onClick={() => navigate(`/choice/${muscleGroup}`)}>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M19 12H5M12 19l-7-7 7-7"/>
        </svg>
        Back
      </button>

      <div className="exercise-header">
        <h1>{muscle.name}</h1>
        <p className="muscle-description">{muscle.description}</p>
      </div>

      <div className="video-container">
        <div className="video-wrapper">
          <video 
            controls 
            loop
            autoPlay
            muted
            playsInline
            className="exercise-video"
          >
            <source src={`/videos/${muscle.videoFile}`} type="video/mp4" />
            <div className="video-placeholder">
              <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1">
                <rect x="3" y="5" width="18" height="14" rx="2"/>
                <path d="M10 9l5 3-5 3V9z"/>
              </svg>
              <p>Video not found</p>
              <span>Place video file in: public/videos/{muscle.videoFile}</span>
            </div>
          </video>
        </div>
      </div>

      <div className="muscle-info-section">
        <div className="info-card">
          <h3>Muscle Function</h3>
          <p>{muscle.role}</p>
        </div>
        <div className="info-card">
          <h3>Why It Matters</h3>
          <p>{muscle.importance}</p>
        </div>
      </div>


    </div>
  )
}

export default ExercisePage
