import React, { useState, useEffect, useRef } from 'react';
import { Play, Square, History, Activity, Battery, Clock, MapPin } from 'lucide-react';
import { Client } from '@stomp/stompjs';
import SockJS from 'sockjs-client';

const RobotCleanerApp = () => {
  const [activeTab, setActiveTab] = useState('new');
  const [jobs, setJobs] = useState([]);
  const [currentJob, setCurrentJob] = useState(null);
  const [roomLength, setRoomLength] = useState(500);
  const [roomWidth, setRoomWidth] = useState(400);
  const stompRef = useRef(null);
  const isDev = typeof window !== 'undefined' && window.location.port && (window.location.port === '5173' || window.location.port === '5174');
  const API_URL = isDev ? '' : ((import.meta.env && import.meta.env.VITE_API_URL) || 'http://localhost:8080');
  const WS_URL = isDev ? '/ws' : ((import.meta.env && import.meta.env.VITE_WS_URL) || `${API_URL}/ws`);
  const BASIC = ((import.meta.env && import.meta.env.VITE_BASIC_USER) && (import.meta.env && import.meta.env.VITE_BASIC_PASS))
    ? 'Basic ' + btoa(`${import.meta.env.VITE_BASIC_USER}:${import.meta.env.VITE_BASIC_PASS}`)
    : null;

  // Load existing jobs from backend on mount
  useEffect(() => {
    const load = async () => {
      try {
        const res = await fetch(`${API_URL}/api/jobs`, {
          headers: BASIC ? { 'Authorization': BASIC } : undefined
        });
        if (!res.ok) return;
        const data = await res.json();
        setJobs(data.map(j => ({
          jobId: j.id,
          roomLength: j.length,
          roomWidth: j.width,
          area: j.area,
          areaCovered: Math.round(((j.percentage_completed || 0) * j.area) / 100),
          startTime: j.createdAt,
          status: j.status === 'IN_PROGRESS' ? 'RUNNING' : j.status,
          elapsedTime: j.durationSeconds || 0,
          telemetry: {
            motorState: 'STOP',
            distances: { front: 0, left: 0, right: 0, back: 0 },
            dirtDetected: false,
            batteryLevel: 100
          }
        })));
      } catch (e) {
        // ignore
      }
    };
    load();
  }, [API_URL]);

  // Subscribe to live telemetry for the current job
  useEffect(() => {
    if (!currentJob) return;
    const client = new Client({
      webSocketFactory: () => new SockJS(WS_URL),
      reconnectDelay: 2000,
    });
    stompRef.current = client;
    client.onConnect = () => {
      client.subscribe(`/topic/telemetry.${currentJob.jobId}`, (msg) => {
        try {
          const s = JSON.parse(msg.body);
          setJobs(prev => prev.map(j => j.jobId === currentJob.jobId ? {
            ...j,
            elapsedTime: typeof s.elapsedSeconds === 'number' ? s.elapsedSeconds : j.elapsedTime,
            areaCovered: typeof s.areaCoveredCm2 === 'number' ? Math.min(s.areaCoveredCm2, j.area) : j.areaCovered,
            telemetry: {
              motorState: s.motorState || j.telemetry.motorState,
              distances: {
                front: typeof s.frontCm === 'number' ? s.frontCm : j.telemetry.distances.front,
                left: typeof s.leftCm === 'number' ? s.leftCm : j.telemetry.distances.left,
                right: typeof s.rightCm === 'number' ? s.rightCm : j.telemetry.distances.right,
                back: j.telemetry.distances.back
              },
              dirtDetected: !!s.dirtDetected,
              batteryLevel: typeof s.batteryLevelPercent === 'number' ? s.batteryLevelPercent : j.telemetry.batteryLevel,
            },
            status: 'RUNNING'
          } : j));
        } catch (_) {}
      });
    };
    client.activate();
    return () => { try { client.deactivate(); } catch (_) {} };
  }, [WS_URL, currentJob]);

  const startCleaning = async () => {
    try {
      const res = await fetch(`${API_URL}/api/jobs`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(BASIC ? { 'Authorization': BASIC } : {})
        },
        body: JSON.stringify({ length: roomLength, width: roomWidth })
      });
      if (!res.ok) throw new Error('Failed to start job');
      const created = await res.json();
      const newJob = {
        jobId: created.id,
        roomLength: created.length,
        roomWidth: created.width,
        area: created.area,
        areaCovered: 0,
        startTime: created.createdAt,
        status: 'RUNNING',
        elapsedTime: 0,
        telemetry: {
          motorState: 'FORWARD',
          distances: { front: 0, left: 0, right: 0, back: 0 },
          dirtDetected: false,
          batteryLevel: 100
        }
      };
      setJobs(prev => [newJob, ...prev]);
      setCurrentJob(newJob);
      setActiveTab('status');
    } catch (error) {
      console.error('Failed to start cleaning:', error);
    }
  };

  const stopCleaning = async (jobId) => {
    try {
      const res = await fetch(`${API_URL}/api/jobs/${jobId}/complete`, {
        method: 'POST',
        headers: BASIC ? { 'Authorization': BASIC } : undefined
      });
      if (!res.ok) throw new Error('Failed to complete job');
      setJobs(prev => prev.map(job => 
        job.jobId === jobId 
          ? { ...job, status: 'COMPLETED', endTime: new Date().toISOString(), duration: job.elapsedTime }
          : job
      ));
      if (stompRef.current) { try { stompRef.current.deactivate(); } catch (_) {} }
    } catch (error) {
      console.error('Failed to stop cleaning:', error);
    }
  };

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const formatArea = (area) => {
    return (area / 10000).toFixed(1) + ' m²';
  };

  const getProgressPercentage = (job) => {
    return Math.round((job.areaCovered / job.area) * 100);
  };

  const runningJob = jobs.find(job => job.status === 'RUNNING');

  return (
    <div className="min-h-screen bg-gray-50 p-4">
      <div className="max-w-4xl mx-auto">
        <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
          <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-3">
            <div className="w-12 h-12 bg-blue-600 rounded-xl flex items-center justify-center">
              <Activity className="w-7 h-7 text-white" />
            </div>
            Robot Cleaner Control
          </h1>
          <p className="text-gray-600 mt-2">Manage your autonomous cleaning robot</p>
        </div>

        <div className="bg-white rounded-lg shadow-sm mb-6">
          <div className="flex border-b">
            {[
              { id: 'new', label: 'New Cleaning', icon: Play },
              { id: 'status', label: 'Live Status', icon: Activity },
              { id: 'history', label: 'History', icon: History }
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-6 py-4 font-medium border-b-2 transition-colors ${
                  activeTab === tab.id
                    ? 'border-blue-600 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700'
                }`}
              >
                <tab.icon className="w-5 h-5" />
                {tab.label}
              </button>
            ))}
          </div>

          <div className="p-6">
            {activeTab === 'new' && (
              <div className="space-y-6">
                <h2 className="text-2xl font-semibold text-gray-900">Start New Cleaning Job</h2>
                
                <div className="grid md:grid-cols-2 gap-8">
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Room Length (cm)
                      </label>
                      <input
                        type="number"
                        value={roomLength}
                        onChange={(e) => setRoomLength(parseInt(e.target.value))}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        min="100"
                        max="1000"
                      />
                    </div>
                    
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Room Width (cm)
                      </label>
                      <input
                        type="number"
                        value={roomWidth}
                        onChange={(e) => setRoomWidth(parseInt(e.target.value))}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        min="100"
                        max="1000"
                      />
                    </div>

                    <div className="bg-gray-50 p-4 rounded-lg">
                      <div className="text-sm text-gray-600">Estimated Area:</div>
                      <div className="text-2xl font-bold text-gray-900">
                        {formatArea(roomLength * roomWidth)}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col justify-center">
                    <div className="bg-blue-50 p-6 rounded-lg text-center">
                      <MapPin className="w-16 h-16 text-blue-600 mx-auto mb-4" />
                      <h3 className="text-lg font-semibold text-gray-900 mb-2">Ready to Clean</h3>
                      <p className="text-gray-600 mb-4">
                        Robot will systematically clean the entire {formatArea(roomLength * roomWidth)} area
                      </p>
                      <button
                        onClick={startCleaning}
                        disabled={runningJob}
                        className={`w-full px-6 py-3 rounded-lg font-medium flex items-center justify-center gap-2 ${
                          runningJob
                            ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                            : 'bg-blue-600 text-white hover:bg-blue-700'
                        }`}
                      >
                        <Play className="w-5 h-5" />
                        {runningJob ? 'Cleaning in Progress...' : 'Start Cleaning'}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'status' && (
              <div className="space-y-6">
                <h2 className="text-2xl font-semibold text-gray-900">Live Robot Status</h2>
                
                {runningJob ? (
                  <div className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                      <div className="bg-blue-50 p-4 rounded-lg">
                        <div className="text-sm text-blue-600 font-medium">Progress</div>
                        <div className="text-2xl font-bold text-blue-900">
                          {getProgressPercentage(runningJob)}%
                        </div>
                      </div>
                      <div className="bg-green-50 p-4 rounded-lg">
                        <div className="text-sm text-green-600 font-medium">Area Cleaned</div>
                        <div className="text-2xl font-bold text-green-900">
                          {formatArea(runningJob.areaCovered)}
                        </div>
                      </div>
                      <div className="bg-purple-50 p-4 rounded-lg flex items-center gap-2">
                        <Clock className="w-5 h-5 text-purple-600" />
                        <div>
                          <div className="text-sm text-purple-600 font-medium">Time</div>
                          <div className="text-2xl font-bold text-purple-900">
                            {formatTime(runningJob.elapsedTime)}
                          </div>
                        </div>
                      </div>
                      <div className="bg-orange-50 p-4 rounded-lg flex items-center gap-2">
                        <Battery className="w-5 h-5 text-orange-600" />
      <div>
                          <div className="text-sm text-orange-600 font-medium">Battery</div>
                          <div className="text-2xl font-bold text-orange-900">
                            {Math.round(runningJob.telemetry.batteryLevel)}%
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="bg-white p-6 rounded-lg border">
                      <h3 className="font-semibold text-gray-900 mb-4">Cleaning Progress</h3>
                      <div className="w-full bg-gray-200 rounded-full h-4">
                        <div 
                          className="bg-blue-600 h-4 rounded-full transition-all duration-1000"
                          style={{ width: `${getProgressPercentage(runningJob)}%` }}
                        />
                      </div>
                      <div className="flex justify-between text-sm text-gray-600 mt-2">
                        <span>0%</span>
                        <span className="font-medium">{getProgressPercentage(runningJob)}% Complete</span>
                        <span>100%</span>
                      </div>
                    </div>

                    <div className="bg-white p-6 rounded-lg border">
                      <h3 className="font-semibold text-gray-900 mb-4">Live Sensor Data</h3>
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        {Object.entries(runningJob.telemetry.distances).map(([direction, distance]) => (
                          <div key={direction} className="text-center p-3 bg-gray-50 rounded-lg">
                            <div className="text-xs text-gray-500 uppercase font-medium">{direction}</div>
                            <div className="text-xl font-bold text-gray-900">{distance}cm</div>
                            <div className={`${
                              distance < 30 ? 'text-red-600' : distance < 50 ? 'text-yellow-600' : 'text-green-600'
                            } text-xs mt-1`}>
                              {distance < 30 ? 'Close' : distance < 50 ? 'Near' : 'Clear'}
                            </div>
                          </div>
                        ))}
                      </div>
                      
                      <div className="mt-4 flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <div className="text-sm text-gray-600">Motor State:</div>
                          <div className="px-2 py-1 bg-green-100 text-green-800 text-sm rounded font-medium">
                            {runningJob.telemetry.motorState}
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <div className="text-sm text-gray-600">Dirt Detected:</div>
                          <div className={`${
                            runningJob.telemetry.dirtDetected ? 'bg-red-500' : 'bg-green-500'
                          } w-3 h-3 rounded-full`} />
                        </div>
                      </div>
                    </div>

                    <div className="text-center">
                      <button
                        onClick={() => stopCleaning(runningJob.jobId)}
                        className="px-8 py-3 bg-red-600 text-white rounded-lg font-medium hover:bg-red-700 flex items-center gap-2 mx-auto"
                      >
                        <Square className="w-5 h-5" />
                        Stop Cleaning
                      </button>
                    </div>
      </div>
                ) : (
                  <div className="text-center py-12">
                    <Activity className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">No Active Cleaning Job</h3>
                    <p className="text-gray-600 mb-4">Start a new cleaning job to see live status and telemetry data</p>
                    <button
                      onClick={() => setActiveTab('new')}
                      className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                    >
                      Start New Job
        </button>
                  </div>
                )}
              </div>
            )}

            {activeTab === 'history' && (
              <div className="space-y-6">
                <h2 className="text-2xl font-semibold text-gray-900">Cleaning History</h2>
                
                {jobs.length > 0 ? (
                  <div className="space-y-4">
                    {jobs.map((job) => (
                      <div key={job.jobId} className="bg-white p-6 rounded-lg border hover:shadow-md transition-shadow">
                        <div className="flex items-center justify-between">
                          <div className="flex-1">
                            <div className="flex items-center gap-3 mb-2">
                              <h3 className="font-semibold text-gray-900">
                                Job #{job.jobId.toString().slice(-4)}
                              </h3>
                              <span className={`${
                                job.status === 'COMPLETED' 
                                  ? 'bg-green-100 text-green-800' 
                                  : job.status === 'RUNNING'
                                  ? 'bg-blue-100 text-blue-800'
                                  : 'bg-gray-100 text-gray-800'
                              } px-2 py-1 text-xs font-medium rounded-full`}>
                                {job.status}
                              </span>
                            </div>
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                              <div>
                                <div className="text-gray-500">Area</div>
                                <div className="font-medium">{formatArea(job.area)}</div>
                              </div>
                              <div>
                                <div className="text-gray-500">Cleaned</div>
                                <div className="font-medium">{formatArea(job.areaCovered)}</div>
                              </div>
                              <div>
                                <div className="text-gray-500">Duration</div>
                                <div className="font-medium">
                                  {job.duration ? formatTime(job.duration) : formatTime(job.elapsedTime)}
                                </div>
                              </div>
                              <div>
                                <div className="text-gray-500">Started</div>
                                <div className="font-medium">
                                  {new Date(job.startTime).toLocaleTimeString()}
                                </div>
                              </div>
                            </div>
                          </div>
                          <div className="text-right">
                            <div className="text-2xl font-bold text-gray-900">
                              {getProgressPercentage(job)}%
                            </div>
                            <div className="text-sm text-gray-500">Complete</div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-12">
                    <History className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">No Cleaning History</h3>
                    <p className="text-gray-600">Completed cleaning jobs will appear here</p>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default RobotCleanerApp;
