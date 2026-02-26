import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card';
import { analyzeJD } from '../utils/skillExtractor';
import { saveAnalysis } from '../utils/storage';
import { FileText, Building2, Briefcase, Sparkles, AlertTriangle } from 'lucide-react';

export const JDAnalyzer: React.FC = () => {
  const navigate = useNavigate();
  const [company, setCompany] = useState('');
  const [role, setRole] = useState('');
  const [jdText, setJdText] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [showWarning, setShowWarning] = useState(false);

  const handleJdChange = (value: string) => {
    setJdText(value);
    setShowWarning(value.length > 0 && value.length < 200);
  };

  const handleAnalyze = () => {
    if (!jdText.trim()) return;
    
    setIsAnalyzing(true);
    
    // Simulate brief processing
    setTimeout(() => {
      const result = analyzeJD(company, role, jdText);
      saveAnalysis(result);
      navigate('/results', { state: { result } });
      setIsAnalyzing(false);
    }, 500);
  };

  return (
    <div className="max-w-4xl mx-auto">
      <div className="mb-8">
        <h2 className="text-2xl font-bold text-gray-900 mb-2">JD Analyzer</h2>
        <p className="text-gray-600">
          Paste a job description to extract skills, generate a preparation plan, and assess your readiness.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-primary" />
            Analyze Job Description
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-6">
            {/* Company and Role */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  <Building2 className="w-4 h-4 inline mr-1" />
                  Company Name
                </label>
                <input
                  type="text"
                  value={company}
                  onChange={(e) => setCompany(e.target.value)}
                  placeholder="e.g., Google, Microsoft"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  <Briefcase className="w-4 h-4 inline mr-1" />
                  Role / Position
                </label>
                <input
                  type="text"
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  placeholder="e.g., Software Engineer"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
                />
              </div>
            </div>

            {/* JD Text */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                <FileText className="w-4 h-4 inline mr-1" />
                Job Description <span className="text-red-500">*</span>
              </label>
              <textarea
                value={jdText}
                onChange={(e) => handleJdChange(e.target.value)}
                placeholder="Paste the full job description here..."
                rows={12}
                className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent resize-none ${
                  showWarning ? 'border-amber-400 bg-amber-50' : 'border-gray-300'
                }`}
              />
              
              {/* Warning for short JD */}
              {showWarning && (
                <div className="flex items-start gap-2 mt-2 p-3 bg-amber-100 rounded-lg">
                  <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                  <p className="text-sm text-amber-800">
                    This JD is too short to analyze deeply. Paste full JD for better output.
                  </p>
                </div>
              )}
              
              <p className="text-sm text-gray-500 mt-2">
                {jdText.length} characters
                {jdText.length >= 200 && jdText.length < 800 && (
                  <span className="text-green-600 ml-2">✓ Good length</span>
                )}
                {jdText.length >= 800 && (
                  <span className="text-green-600 ml-2">✓ Detailed JD (+10 readiness points)</span>
                )}
              </p>
            </div>

            {/* Analyze Button */}
            <button
              onClick={handleAnalyze}
              disabled={!jdText.trim() || isAnalyzing}
              className="w-full bg-primary hover:bg-primary-600 disabled:bg-gray-300 text-white font-semibold py-4 px-6 rounded-lg transition-colors flex items-center justify-center gap-2"
            >
              {isAnalyzing ? (
                <>
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  Analyzing...
                </>
              ) : (
                <>
                  <Sparkles className="w-5 h-5" />
                  Analyze & Generate Plan
                </>
              )}
            </button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
