import React, { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { Dumbbell, Flame, Clock, Trophy, Plus, Play, Pause, RotateCcw, TrendingUp, Calendar, Target, Activity, ChevronRight, X, LogIn, LogOut, User, Mail, Lock } from 'lucide-react';

interface Workout {
  id: string;
  type: string;
  duration: number;
  calories: number;
  date: string;
  exercises?: { name: string; sets: number; reps: number; weight?: number }[];
}

interface Exercise {
  name: string;
  sets: number;
  reps: number;
  weight?: number;
}

const AppLayout: React.FC = () => {
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'dashboard' | 'log' | 'history' | 'goals'>('dashboard');
  const [workouts, setWorkouts] = useState<Workout[]>([]);
  const [showWorkoutModal, setShowWorkoutModal] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [authLoading, setAuthLoading] = useState(false);
  const [selectedWorkoutType, setSelectedWorkoutType] = useState('');
  const [timerRunning, setTimerRunning] = useState(false);
  const [timerSeconds, setTimerSeconds] = useState(0);
  const [currentExercises, setCurrentExercises] = useState<Exercise[]>([]);
  const [newExercise, setNewExercise] = useState({ name: '', sets: 3, reps: 10, weight: 0 });

  const workoutTypes = [
    { name: 'Strength Training', icon: Dumbbell, color: 'bg-blue-500', calories: 8 },
    { name: 'Cardio', icon: Activity, color: 'bg-red-500', calories: 10 },
    { name: 'HIIT', icon: Flame, color: 'bg-orange-500', calories: 14 },
    { name: 'Yoga', icon: Target, color: 'bg-purple-500', calories: 3 },
    { name: 'Cycling', icon: TrendingUp, color: 'bg-green-500', calories: 10 },
    { name: 'Running', icon: Activity, color: 'bg-pink-500', calories: 11 },
    { name: 'Swimming', icon: Activity, color: 'bg-cyan-500', calories: 9 },
    { name: 'Sports', icon: Trophy, color: 'bg-yellow-500', calories: 8 },
  ];

  // Check auth state on mount
  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
      setLoading(false);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });

    return () => subscription.unsubscribe();
  }, []);

  // Fetch workouts when user changes
  useEffect(() => {
    if (user) {
      fetchWorkouts();
    } else {
      setWorkouts([]);
    }
  }, [user]);

  const fetchWorkouts = async () => {
    const { data, error } = await supabase
      .from('workouts')
      .select('*')
      .order('date', { ascending: false });
    
    if (!error && data) {
      setWorkouts(data);
    }
  };

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthLoading(true);

    try {
      if (authMode === 'signup') {
        const { error } = await supabase.auth.signUp({ email, password });
        if (error) throw error;
        setAuthError('Check your email for confirmation link!');
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        setShowAuthModal(false);
      }
    } catch (err: any) {
      setAuthError(err.message);
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
  };

  const totalWorkouts = workouts.length;
  const totalCalories = workouts.reduce((sum, w) => sum + w.calories, 0);
  const totalMinutes = workouts.reduce((sum, w) => sum + w.duration, 0);
  const weeklyGoal = 5;
  const weeklyCompleted = workouts.filter(w => {
    const workoutDate = new Date(w.date);
    const today = new Date();
    const weekAgo = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000);
    return workoutDate >= weekAgo;
  }).length;

  // Calculate streak
  const calculateStreak = () => {
    if (workouts.length === 0) return 0;
    const sortedDates = [...new Set(workouts.map(w => w.date))].sort().reverse();
    let streak = 0;
    const today = new Date().toISOString().split('T')[0];
    let checkDate = today;
    
    for (const date of sortedDates) {
      if (date === checkDate || date === new Date(new Date(checkDate).getTime() - 86400000).toISOString().split('T')[0]) {
        streak++;
        checkDate = date;
      } else {
        break;
      }
    }
    return streak;
  };
  const currentStreak = calculateStreak();

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (timerRunning) {
      interval = setInterval(() => setTimerSeconds(s => s + 1), 1000);
    }
    return () => clearInterval(interval);
  }, [timerRunning]);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const startWorkout = (type: string) => {
    if (!user) {
      setShowAuthModal(true);
      return;
    }
    setSelectedWorkoutType(type);
    setShowWorkoutModal(true);
    setTimerSeconds(0);
    setCurrentExercises([]);
  };

  const addExercise = () => {
    if (newExercise.name) {
      setCurrentExercises([...currentExercises, { ...newExercise }]);
      setNewExercise({ name: '', sets: 3, reps: 10, weight: 0 });
    }
  };

  const finishWorkout = async () => {
    const workoutType = workoutTypes.find(w => w.name === selectedWorkoutType);
    const duration = Math.floor(timerSeconds / 60) || 1;
    const calories = duration * (workoutType?.calories || 8);
    
    const { data, error } = await supabase.from('workouts').insert({
      user_id: user.id,
      type: selectedWorkoutType,
      duration,
      calories,
      date: new Date().toISOString().split('T')[0],
      exercises: currentExercises.length > 0 ? currentExercises : null,
    }).select().single();

    if (!error && data) {
      setWorkouts([data, ...workouts]);
    }
    
    setShowWorkoutModal(false);
    setTimerRunning(false);
    setTimerSeconds(0);
    setSelectedWorkoutType('');
  };

  const StatCard = ({ icon: Icon, label, value, subtext, color }: { icon: any; label: string; value: string | number; subtext?: string; color: string }) => (
    <div className="bg-white rounded-2xl p-6 shadow-lg hover:shadow-xl transition-all duration-300 border border-gray-100">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-gray-500 text-sm font-medium">{label}</p>
          <p className="text-3xl font-bold text-gray-900 mt-1">{value}</p>
          {subtext && <p className="text-sm text-gray-400 mt-1">{subtext}</p>}
        </div>
        <div className={`${color} p-4 rounded-2xl`}>
          <Icon className="w-6 h-6 text-white" />
        </div>
      </div>
    </div>
  );

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-blue-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-blue-50">
      {/* Header */}
      <header className="bg-white shadow-sm sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="bg-gradient-to-r from-blue-600 to-indigo-600 p-2 rounded-xl">
                <Dumbbell className="w-8 h-8 text-white" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">FitTrack Pro</h1>
                <p className="text-sm text-gray-500">Your personal fitness companion</p>
              </div>
            </div>
            <div className="flex items-center gap-4">
              {user ? (
                <>
                  <button
                    onClick={() => startWorkout('Strength Training')}
                    className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white px-6 py-3 rounded-xl font-semibold flex items-center gap-2 hover:shadow-lg transition-all duration-300 hover:scale-105"
                  >
                    <Plus className="w-5 h-5" />
                    Quick Start
                  </button>
                  <div className="flex items-center gap-2 text-gray-600">
                    <User className="w-5 h-5" />
                    <span className="text-sm hidden sm:inline">{user.email}</span>
                  </div>
                  <button onClick={handleSignOut} className="text-gray-500 hover:text-gray-700 p-2">
                    <LogOut className="w-5 h-5" />
                  </button>
                </>
              ) : (
                <button
                  onClick={() => setShowAuthModal(true)}
                  className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white px-6 py-3 rounded-xl font-semibold flex items-center gap-2 hover:shadow-lg transition-all"
                >
                  <LogIn className="w-5 h-5" />
                  Sign In
                </button>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Navigation Tabs */}
      <nav className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex gap-8 overflow-x-auto">
            {[
              { id: 'dashboard', label: 'Dashboard', icon: Activity },
              { id: 'log', label: 'Log Workout', icon: Plus },
              { id: 'history', label: 'History', icon: Calendar },
              { id: 'goals', label: 'Goals', icon: Target },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`flex items-center gap-2 py-4 border-b-2 transition-all duration-200 whitespace-nowrap ${
                  activeTab === tab.id ? 'border-blue-600 text-blue-600 font-semibold' : 'border-transparent text-gray-500 hover:text-gray-700'
                }`}
              >
                <tab.icon className="w-5 h-5" />
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {!user && (
          <div className="bg-gradient-to-r from-blue-600 to-indigo-600 rounded-2xl p-8 text-white text-center mb-8">
            <h2 className="text-3xl font-bold mb-4">Welcome to FitTrack Pro</h2>
            <p className="text-lg opacity-90 mb-6">Sign in to track your workouts, set goals, and monitor your progress</p>
            <button
              onClick={() => setShowAuthModal(true)}
              className="bg-white text-blue-600 px-8 py-3 rounded-xl font-semibold hover:bg-gray-100 transition-colors"
            >
              Get Started
            </button>
          </div>
        )}

        {activeTab === 'dashboard' && (
          <div className="space-y-8">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <StatCard icon={Dumbbell} label="Total Workouts" value={totalWorkouts} subtext="All time" color="bg-blue-500" />
              <StatCard icon={Flame} label="Calories Burned" value={totalCalories.toLocaleString()} subtext="All time" color="bg-orange-500" />
              <StatCard icon={Clock} label="Active Minutes" value={totalMinutes} subtext="All time" color="bg-green-500" />
              <StatCard icon={Trophy} label="Current Streak" value={`${currentStreak} days`} subtext="Keep it up!" color="bg-purple-500" />
            </div>

            <div className="bg-white rounded-2xl p-6 shadow-lg">
              <h2 className="text-xl font-bold text-gray-900 mb-4">Weekly Progress</h2>
              <div className="flex items-center gap-4 mb-4">
                <div className="flex-1 bg-gray-200 rounded-full h-4 overflow-hidden">
                  <div className="bg-gradient-to-r from-blue-500 to-indigo-600 h-full rounded-full transition-all duration-500" style={{ width: `${Math.min((weeklyCompleted / weeklyGoal) * 100, 100)}%` }} />
                </div>
                <span className="text-lg font-semibold text-gray-700">{weeklyCompleted}/{weeklyGoal}</span>
              </div>
              <p className="text-gray-500">{weeklyCompleted >= weeklyGoal ? "You've crushed your weekly goal!" : `${weeklyGoal - weeklyCompleted} more workout${weeklyGoal - weeklyCompleted > 1 ? 's' : ''} to reach your goal`}</p>
            </div>

            <div className="bg-white rounded-2xl p-6 shadow-lg">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-bold text-gray-900">Recent Workouts</h2>
                <button onClick={() => setActiveTab('history')} className="text-blue-600 font-medium flex items-center gap-1 hover:gap-2 transition-all">
                  View All <ChevronRight className="w-4 h-4" />
                </button>
              </div>
              {workouts.length === 0 ? (
                <p className="text-gray-500 text-center py-8">No workouts yet. Start your first workout!</p>
              ) : (
                <div className="space-y-4">
                  {workouts.slice(0, 5).map((workout) => (
                    <div key={workout.id} className="flex items-center justify-between p-4 bg-gray-50 rounded-xl hover:bg-gray-100 transition-colors">
                      <div className="flex items-center gap-4">
                        <div className={`${workoutTypes.find(w => w.name === workout.type)?.color || 'bg-gray-500'} p-3 rounded-xl`}>
                          <Dumbbell className="w-5 h-5 text-white" />
                        </div>
                        <div>
                          <p className="font-semibold text-gray-900">{workout.type}</p>
                          <p className="text-sm text-gray-500">{workout.date}</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="font-semibold text-gray-900">{workout.duration} min</p>
                        <p className="text-sm text-orange-500">{workout.calories} cal</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'log' && (
          <div className="space-y-8">
            <div className="text-center mb-8">
              <h2 className="text-3xl font-bold text-gray-900">Choose Your Workout</h2>
              <p className="text-gray-500 mt-2">Select a workout type to get started</p>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
              {workoutTypes.map((type) => (
                <button key={type.name} onClick={() => startWorkout(type.name)} className="bg-white rounded-2xl p-6 shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105 text-center group">
                  <div className={`${type.color} p-4 rounded-2xl mx-auto w-fit mb-4 group-hover:scale-110 transition-transform`}>
                    <type.icon className="w-8 h-8 text-white" />
                  </div>
                  <p className="font-semibold text-gray-900">{type.name}</p>
                  <p className="text-sm text-gray-500 mt-1">~{type.calories} cal/min</p>
                </button>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'history' && (
          <div className="bg-white rounded-2xl p-6 shadow-lg">
            <h2 className="text-xl font-bold text-gray-900 mb-6">Workout History</h2>
            {workouts.length === 0 ? (
              <p className="text-gray-500 text-center py-8">No workouts yet. Start your fitness journey!</p>
            ) : (
              <div className="space-y-4">
                {workouts.map((workout) => (
                  <div key={workout.id} className="flex items-center justify-between p-4 bg-gray-50 rounded-xl hover:bg-gray-100 transition-colors">
                    <div className="flex items-center gap-4">
                      <div className={`${workoutTypes.find(w => w.name === workout.type)?.color || 'bg-gray-500'} p-3 rounded-xl`}>
                        <Dumbbell className="w-5 h-5 text-white" />
                      </div>
                      <div>
                        <p className="font-semibold text-gray-900">{workout.type}</p>
                        <p className="text-sm text-gray-500">{workout.date}</p>
                        {workout.exercises && <p className="text-xs text-blue-500 mt-1">{workout.exercises.length} exercises logged</p>}
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold text-gray-900">{workout.duration} min</p>
                      <p className="text-sm text-orange-500">{workout.calories} cal</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'goals' && (
          <div className="space-y-6">
            <div className="bg-white rounded-2xl p-6 shadow-lg">
              <h2 className="text-xl font-bold text-gray-900 mb-6">Your Fitness Goals</h2>
              <div className="space-y-6">
                {[
                  { label: 'Weekly Workouts', current: weeklyCompleted, target: weeklyGoal, color: '#3b82f6' },
                  { label: 'Monthly Calories', current: totalCalories, target: 10000, color: '#f97316' },
                  { label: 'Active Minutes', current: totalMinutes, target: 500, color: '#22c55e' },
                ].map((goal) => (
                  <div key={goal.label}>
                    <div className="flex justify-between mb-2">
                      <span className="font-medium text-gray-700">{goal.label}</span>
                      <span className="text-gray-500">{goal.current} / {goal.target}</span>
                    </div>
                    <div className="bg-gray-200 rounded-full h-3 overflow-hidden">
                      <div className="h-full rounded-full transition-all duration-500" style={{ width: `${Math.min((goal.current / goal.target) * 100, 100)}%`, backgroundColor: goal.color }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <div className="bg-gradient-to-r from-blue-600 to-indigo-600 rounded-2xl p-6 text-white">
              <h3 className="text-xl font-bold mb-2">Personal Records</h3>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-4">
                <div className="bg-white/20 rounded-xl p-4">
                  <p className="text-sm opacity-80">Longest Workout</p>
                  <p className="text-2xl font-bold">{workouts.length > 0 ? Math.max(...workouts.map(w => w.duration)) : 0} min</p>
                </div>
                <div className="bg-white/20 rounded-xl p-4">
                  <p className="text-sm opacity-80">Most Calories</p>
                  <p className="text-2xl font-bold">{workouts.length > 0 ? Math.max(...workouts.map(w => w.calories)) : 0} cal</p>
                </div>
                <div className="bg-white/20 rounded-xl p-4">
                  <p className="text-sm opacity-80">Best Streak</p>
                  <p className="text-2xl font-bold">{currentStreak} days</p>
                </div>
                <div className="bg-white/20 rounded-xl p-4">
                  <p className="text-sm opacity-80">Total Workouts</p>
                  <p className="text-2xl font-bold">{totalWorkouts}</p>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Auth Modal */}
      {showAuthModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl p-6 max-w-md w-full">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-bold text-gray-900">{authMode === 'login' ? 'Sign In' : 'Create Account'}</h3>
              <button onClick={() => { setShowAuthModal(false); setAuthError(''); }} className="text-gray-400 hover:text-gray-600">
                <X className="w-6 h-6" />
              </button>
            </div>
            <form onSubmit={handleAuth} className="space-y-4">
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} required className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent" />
              </div>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={6} className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent" />
              </div>
              {authError && <p className={`text-sm ${authError.includes('Check') ? 'text-green-600' : 'text-red-600'}`}>{authError}</p>}
              <button type="submit" disabled={authLoading} className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 text-white py-3 rounded-xl font-semibold hover:shadow-lg transition-all disabled:opacity-50">
                {authLoading ? 'Loading...' : authMode === 'login' ? 'Sign In' : 'Create Account'}
              </button>
            </form>
            <p className="text-center text-gray-500 mt-4">
              {authMode === 'login' ? "Don't have an account? " : "Already have an account? "}
              <button onClick={() => { setAuthMode(authMode === 'login' ? 'signup' : 'login'); setAuthError(''); }} className="text-blue-600 font-medium">
                {authMode === 'login' ? 'Sign Up' : 'Sign In'}
              </button>
            </p>
          </div>
        </div>
      )}

      {/* Workout Modal */}
      {showWorkoutModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl p-6 max-w-lg w-full max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-bold text-gray-900">{selectedWorkoutType}</h3>
              <button onClick={() => { setShowWorkoutModal(false); setTimerRunning(false); }} className="text-gray-400 hover:text-gray-600">
                <X className="w-6 h-6" />
              </button>
            </div>
            <div className="text-center mb-6">
              <p className="text-6xl font-bold text-gray-900 font-mono">{formatTime(timerSeconds)}</p>
              <div className="flex justify-center gap-4 mt-4">
                <button onClick={() => setTimerRunning(!timerRunning)} className={`${timerRunning ? 'bg-yellow-500' : 'bg-green-500'} text-white p-4 rounded-full hover:opacity-90 transition-opacity`}>
                  {timerRunning ? <Pause className="w-6 h-6" /> : <Play className="w-6 h-6" />}
                </button>
                <button onClick={() => { setTimerSeconds(0); setTimerRunning(false); }} className="bg-gray-200 text-gray-700 p-4 rounded-full hover:bg-gray-300 transition-colors">
                  <RotateCcw className="w-6 h-6" />
                </button>
              </div>
            </div>
            <div className="border-t pt-6">
              <h4 className="font-semibold text-gray-900 mb-4">Log Exercises</h4>
              <div className="grid grid-cols-2 gap-3 mb-4">
                <input type="text" placeholder="Exercise name" value={newExercise.name} onChange={(e) => setNewExercise({ ...newExercise, name: e.target.value })} className="col-span-2 px-4 py-2 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent" />
                <input type="number" placeholder="Sets" value={newExercise.sets} onChange={(e) => setNewExercise({ ...newExercise, sets: parseInt(e.target.value) || 0 })} className="px-4 py-2 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent" />
                <input type="number" placeholder="Reps" value={newExercise.reps} onChange={(e) => setNewExercise({ ...newExercise, reps: parseInt(e.target.value) || 0 })} className="px-4 py-2 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent" />
                <input type="number" placeholder="Weight (lbs)" value={newExercise.weight || ''} onChange={(e) => setNewExercise({ ...newExercise, weight: parseInt(e.target.value) || 0 })} className="px-4 py-2 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent" />
                <button onClick={addExercise} className="bg-blue-100 text-blue-600 px-4 py-2 rounded-xl font-medium hover:bg-blue-200 transition-colors">Add</button>
              </div>
              {currentExercises.length > 0 && (
                <div className="space-y-2 mb-4">
                  {currentExercises.map((ex, i) => (
                    <div key={i} className="flex justify-between items-center bg-gray-50 px-4 py-2 rounded-xl">
                      <span className="font-medium">{ex.name}</span>
                      <span className="text-gray-500">{ex.sets}x{ex.reps} {ex.weight ? `@ ${ex.weight}lbs` : ''}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <button onClick={finishWorkout} className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 text-white py-4 rounded-xl font-semibold hover:shadow-lg transition-all duration-300 mt-4">
              Finish Workout
            </button>
          </div>
        </div>
      )}

      {/* Footer */}
      <footer className="bg-gray-900 text-white mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            <div>
              <div className="flex items-center gap-2 mb-4">
                <Dumbbell className="w-6 h-6 text-blue-400" />
                <span className="font-bold text-xl">FitTrack Pro</span>
              </div>
              <p className="text-gray-400">Your personal fitness companion for tracking workouts and achieving your goals.</p>
            </div>
            <div>
              <h4 className="font-semibold mb-4">Features</h4>
              <ul className="space-y-2 text-gray-400">
                <li>Workout Tracking</li>
                <li>Progress Analytics</li>
                <li>Goal Setting</li>
                <li>Exercise Library</li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold mb-4">Support</h4>
              <ul className="space-y-2 text-gray-400">
                <li>Help Center</li>
                <li>Contact Us</li>
                <li>Privacy Policy</li>
                <li>Terms of Service</li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold mb-4">Stay Connected</h4>
              <p className="text-gray-400 mb-4">Get fitness tips and updates</p>
              <div className="flex gap-2">
                <input type="email" placeholder="Your email" className="flex-1 px-4 py-2 rounded-lg bg-gray-800 border border-gray-700 text-white placeholder-gray-500 focus:ring-2 focus:ring-blue-500" />
                <button className="bg-blue-600 px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors">Subscribe</button>
              </div>
            </div>
          </div>
          <div className="border-t border-gray-800 mt-8 pt-8 text-center text-gray-400">
            <p>&copy; 2025 FitTrack Pro. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default AppLayout;
