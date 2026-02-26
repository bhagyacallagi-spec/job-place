import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card';
import { CircularProgress } from '../components/CircularProgress';
import type { AnalysisResult } from '../utils/skillExtractor';
import { calculateLiveScore } from '../utils/skillExtractor';
import { updateAnalysis } from '../utils/storage';
import { 
  Target, 
  CheckCircle, 
  Calendar, 
  HelpCircle, 
  ArrowLeft,
  Code,
  Database,
  Cloud,
  Globe,
  Beaker,
  Cpu,
  Copy,
  Download,
  AlertCircle,
  Play,
  Building2,
  Users,
  Briefcase,
  Info,
  CheckSquare
} from 'lucide-react';

interface LocationState {
  result?: AnalysisResult;
}

interface SkillCategoryProps {
  title: string;
  skills: string[];
  icon: React.ReactNode;
  confidenceMap: Record<string, 'know' | 'practice'>;
  onToggle: (skill: string) => void;
}

const SkillCategory: React.FC<SkillCategoryProps> = ({ 
  title, 
  skills, 
  icon,
  confidenceMap,
  onToggle
}) => {
  if (skills.length === 0) return null;
  return (
    <div className="mb-4">
      <h4 className="text-sm font-medium text-gray-700 mb-2 flex items-center gap-2">
        {icon}
        {title}
      </h4>
      <div className="flex flex-wrap gap-2">
        {skills.map((skill, idx) => {
          const confidence = confidenceMap[skill] || 'practice';
          return (
            <button
              key={idx}
              onClick={() => onToggle(skill)}
              className={`px-3 py-1 rounded-full text-sm font-medium transition-all ${
                confidence === 'know'
                  ? 'bg-green-100 text-green-700 border-2 border-green-300'
                  : 'bg-amber-100 text-amber-700 border-2 border-amber-300'
              }`}
              title={confidence === 'know' ? 'I know this - Click to mark as need practice' : 'Need practice - Click to mark as known'}
            >
              {skill}
              <span className="ml-1 text-xs">
                {confidence === 'know' ? '✓' : '?'}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};

export const Results: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { result: initialResult } = (location.state as LocationState) || {};
  
  const [result, setResult] = useState<AnalysisResult | undefined>(initialResult);
  const [liveScore, setLiveScore] = useState<number>(initialResult?.finalScore || 0);

  useEffect(() => {
    if (result) {
      const newScore = calculateLiveScore(result.baseReadinessScore, result.skillConfidenceMap);
      setLiveScore(newScore);
    }
  }, [result?.skillConfidenceMap]);

  if (!result) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-600 mb-4">No analysis results found.</p>
        <button 
          onClick={() => navigate('/dashboard/analyze')}
          className="bg-primary text-white px-6 py-2 rounded-lg hover:bg-primary-600"
        >
          Analyze a Job Description
        </button>
      </div>
    );
  }

  const { 
    company, 
    role, 
    extractedSkills, 
    baseReadinessScore,
    skillConfidenceMap,
    plan, 
    checklist, 
    questions 
  } = result;

  const hasAnySkills = Object.values(extractedSkills).some(arr => arr.length > 0);

  const handleSkillToggle = (skill: string) => {
    const newConfidenceMap: Record<string, 'know' | 'practice'> = {
      ...skillConfidenceMap,
      [skill]: skillConfidenceMap[skill] === 'know' ? 'practice' : 'know'
    };
    const newFinalScore = calculateLiveScore(baseReadinessScore, newConfidenceMap);
    const updatedResult: AnalysisResult = {
      ...result,
      skillConfidenceMap: newConfidenceMap,
      finalScore: newFinalScore,
      readinessScore: newFinalScore,
      updatedAt: new Date().toISOString()
    };
    setResult(updatedResult);
    updateAnalysis(updatedResult);
  };

  const getWeakSkills = (): string[] => {
    return Object.entries(skillConfidenceMap)
      .filter(([_, confidence]) => confidence === 'practice')
      .map(([skill]) => skill)
      .slice(0, 3);
  };

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    alert(`${label} copied to clipboard!`);
  };

  const generatePlanText = () => {
    return plan.map(day => 
      `Day ${day.day}: ${day.title}\n${day.tasks.map(t => `- ${t}`).join('\n')}`
    ).join('\n\n');
  };

  const generateChecklistText = () => {
    return checklist.map(round =>
      `${round.round}: ${round.title}\n${round.items.map(i => `- [ ] ${i}`).join('\n')}`
    ).join('\n\n');
  };

  const generateQuestionsText = () => {
    return questions.map((q, i) => `${i + 1}. ${q}`).join('\n');
  };

  const downloadAsTxt = () => {
    const content = `
PLACEMENT READINESS ANALYSIS
============================

Company: ${company || 'N/A'}
Role: ${role || 'N/A'}
Date: ${new Date(result.createdAt).toLocaleDateString()}
Readiness Score: ${liveScore}/100

SKILLS ASSESSED
===============
${Object.entries(extractedSkills)
  .filter(([_, skills]) => skills.length > 0)
  .map(([category, skills]) => 
    `${category.toUpperCase()}:\n${skills.map((s: string) => `  - ${s} (${skillConfidenceMap[s] === 'know' ? '✓ Known' : '? Practice'})`).join('\n')}`
  ).join('\n\n')}

7-DAY PREPARATION PLAN
======================
${generatePlanText()}

ROUND-WISE CHECKLIST
====================
${generateChecklistText()}

INTERVIEW QUESTIONS
===================
${generateQuestionsText()}

RECOMMENDED NEXT ACTIONS
========================
Top weak areas to focus on: ${getWeakSkills().join(', ') || 'None - Great job!'}
Start with Day 1 of your preparation plan.
`;

    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${company || 'analysis'}_${role || 'results'}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="max-w-6xl mx-auto">
      {/* Header */}
      <div className="flex items-center gap-4 mb-6">
        <button 
          onClick={() => navigate(-1)}
          className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div className="flex-1">
          <h2 className="text-2xl font-bold text-gray-900">
            {company || 'Unknown Company'} - {role || 'Unknown Role'}
          </h2>
          <p className="text-gray-500">
            Analysis completed on {new Date(result.createdAt).toLocaleDateString()}
          </p>
        </div>
        
        {/* Export Buttons */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => copyToClipboard(generatePlanText(), '7-Day Plan')}
            className="flex items-center gap-2 px-3 py-2 bg-gray-100 hover:bg-gray-200 rounded-lg text-sm font-medium transition-colors"
          >
            <Copy className="w-4 h-4" />
            Copy Plan
          </button>
          <button
            onClick={() => copyToClipboard(generateChecklistText(), 'Checklist')}
            className="flex items-center gap-2 px-3 py-2 bg-gray-100 hover:bg-gray-200 rounded-lg text-sm font-medium transition-colors"
          >
            <Copy className="w-4 h-4" />
            Copy Checklist
          </button>
          <button
            onClick={() => copyToClipboard(generateQuestionsText(), 'Questions')}
            className="flex items-center gap-2 px-3 py-2 bg-gray-100 hover:bg-gray-200 rounded-lg text-sm font-medium transition-colors"
          >
            <Copy className="w-4 h-4" />
            Copy Questions
          </button>
          <button
            onClick={downloadAsTxt}
            className="flex items-center gap-2 px-3 py-2 bg-primary text-white hover:bg-primary-600 rounded-lg text-sm font-medium transition-colors"
          >
            <Download className="w-4 h-4" />
            Download TXT
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column - Readiness & Skills */}
        <div className="space-y-6">
          {/* Readiness Score */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Target className="w-5 h-5 text-primary" />
                Readiness Score
                <span className="text-xs font-normal text-gray-500 ml-2">
                  (Live: updates as you assess skills)
                </span>
              </CardTitle>
            </CardHeader>
            <CardContent className="flex justify-center py-4">
              <CircularProgress value={liveScore} max={100} size={160} strokeWidth={12} />
            </CardContent>
            <div className="px-6 pb-4 text-center">
              <p className="text-sm text-gray-500">
                Base: {baseReadinessScore} | 
                <span className="text-green-600"> +{Object.values(skillConfidenceMap).filter(c => c === 'know').length * 2}</span> | 
                <span className="text-amber-600"> -{Object.values(skillConfidenceMap).filter(c => c === 'practice').length * 2}</span>
              </p>
            </div>
          </Card>

          {/* Extracted Skills */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Code className="w-5 h-5 text-primary" />
                Key Skills Extracted
                <span className="text-xs font-normal text-gray-500 ml-2">
                  (Click to toggle)
                </span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              {!hasAnySkills ? (
                <div className="text-center py-4">
                  <p className="text-gray-500 mb-2">No specific skills detected</p>
                  <span className="px-3 py-1 bg-gray-100 text-gray-700 rounded-full text-sm">
                    General fresher stack
                  </span>
                </div>
              ) : (
                <>
                  <SkillCategory 
                    title="Core CS" 
                    skills={extractedSkills.coreCS} 
                    icon={<Cpu className="w-4 h-4" />}
                    confidenceMap={skillConfidenceMap}
                    onToggle={handleSkillToggle}
                  />
                  <SkillCategory 
                    title="Languages" 
                    skills={extractedSkills.languages} 
                    icon={<Code className="w-4 h-4" />}
                    confidenceMap={skillConfidenceMap}
                    onToggle={handleSkillToggle}
                  />
                  <SkillCategory 
                    title="Web Technologies" 
                    skills={extractedSkills.web} 
                    icon={<Globe className="w-4 h-4" />}
                    confidenceMap={skillConfidenceMap}
                    onToggle={handleSkillToggle}
                  />
                  <SkillCategory 
                    title="Data & Databases" 
                    skills={extractedSkills.data} 
                    icon={<Database className="w-4 h-4" />}
                    confidenceMap={skillConfidenceMap}
                    onToggle={handleSkillToggle}
                  />
                  <SkillCategory 
                    title="Cloud & DevOps" 
                    skills={extractedSkills.cloudDevOps} 
                    icon={<Cloud className="w-4 h-4" />}
                    confidenceMap={skillConfidenceMap}
                    onToggle={handleSkillToggle}
                  />
                  <SkillCategory 
                    title="Testing" 
                    skills={extractedSkills.testing} 
                    icon={<Beaker className="w-4 h-4" />}
                    confidenceMap={skillConfidenceMap}
                    onToggle={handleSkillToggle}
                  />
                </>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Middle & Right Columns */}
        <div className="lg:col-span-2 space-y-6">
          {/* 7-Day Plan */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Calendar className="w-5 h-5 text-primary" />
                7-Day Preparation Plan
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {plan.map((day) => (
                  <div key={day.day} className="border-l-4 border-primary pl-4 py-2">
                    <h4 className="font-semibold text-gray-900">
                      Day {day.day}: {day.title}
                    </h4>
                    <ul className="mt-2 space-y-1">
                      {day.tasks.map((task, idx) => (
                        <li key={idx} className="text-sm text-gray-600 flex items-start gap-2">
                          <span className="text-primary mt-1">•</span>
                          {task}
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Round-wise Checklist */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CheckCircle className="w-5 h-5 text-primary" />
                Round-wise Preparation Checklist
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {checklist.map((round) => (
                  <div key={round.round} className="bg-gray-50 rounded-lg p-4">
                    <h4 className="font-semibold text-gray-900 mb-1">
                      {round.round}: {round.title}
                    </h4>
                    <ul className="space-y-2">
                      {round.items.map((item, idx) => (
                        <li key={idx} className="text-sm text-gray-600 flex items-start gap-2">
                          <input type="checkbox" className="mt-1 rounded text-primary" />
                          {item}
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Interview Questions */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <HelpCircle className="w-5 h-5 text-primary" />
                Likely Interview Questions
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {questions.map((question, idx) => (
                  <div 
                    key={idx} 
                    className="p-3 bg-gray-50 rounded-lg text-sm text-gray-700 hover:bg-gray-100 transition-colors"
                  >
                    <span className="font-medium text-primary mr-2">{idx + 1}.</span>
                    {question}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Company Intel */}
          {result.companyIntel && (
            <Card className="border-l-4 border-l-primary">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Building2 className="w-5 h-5 text-primary" />
                  Company Intel
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                  <div className="bg-gray-50 rounded-lg p-4">
                    <div className="flex items-center gap-2 text-gray-500 mb-1">
                      <Building2 className="w-4 h-4" />
                      <span className="text-sm">Company</span>
                    </div>
                    <p className="font-semibold text-gray-900">{result.companyIntel.name}</p>
                  </div>
                  <div className="bg-gray-50 rounded-lg p-4">
                    <div className="flex items-center gap-2 text-gray-500 mb-1">
                      <Briefcase className="w-4 h-4" />
                      <span className="text-sm">Industry</span>
                    </div>
                    <p className="font-semibold text-gray-900">{result.companyIntel.industry}</p>
                  </div>
                  <div className="bg-gray-50 rounded-lg p-4">
                    <div className="flex items-center gap-2 text-gray-500 mb-1">
                      <Users className="w-4 h-4" />
                      <span className="text-sm">Size</span>
                    </div>
                    <p className="font-semibold text-gray-900">{result.companyIntel.sizeLabel}</p>
                  </div>
                </div>

                <div className="mb-6">
                  <h4 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
                    <Target className="w-4 h-4 text-primary" />
                    Typical Hiring Focus
                  </h4>
                  <ul className="space-y-2">
                    {result.companyIntel.hiringFocus.map((focus, idx) => (
                      <li key={idx} className="flex items-start gap-2 text-sm text-gray-600">
                        <span className="text-primary mt-1">•</span>
                        {focus}
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="flex items-center gap-2 text-xs text-gray-400 bg-gray-50 p-2 rounded">
                  <Info className="w-3 h-3" />
                  Demo Mode: Company intel generated heuristically based on company name and JD analysis.
                </div>
              </CardContent>
            </Card>
          )}

          {/* Round Mapping */}
          {result.companyIntel && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <CheckSquare className="w-5 h-5 text-primary" />
                  Interview Round Mapping
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="relative">
                  {/* Timeline line */}
                  <div className="absolute left-6 top-0 bottom-0 w-0.5 bg-primary-200"></div>
                  
                  <div className="space-y-6">
                    {result.companyIntel.typicalRounds.map((round, idx) => (
                      <div key={idx} className="relative flex gap-4">
                        {/* Timeline dot */}
                        <div className="relative z-10 w-12 h-12 rounded-full bg-primary text-white flex items-center justify-center font-bold text-lg shrink-0">
                          {round.round}
                        </div>
                        
                        <div className="flex-1 bg-gray-50 rounded-lg p-4">
                          <div className="flex items-center justify-between mb-2">
                            <h4 className="font-semibold text-gray-900">{round.name}</h4>
                            <span className="text-xs font-medium text-primary bg-primary-100 px-2 py-1 rounded">
                              Round {round.round}
                            </span>
                          </div>
                          
                          <p className="text-sm text-gray-600 mb-3">{round.description}</p>
                          
                          <div className="bg-white rounded p-3 mb-3 border-l-2 border-primary">
                            <p className="text-xs font-medium text-gray-500 mb-1">Why this round matters:</p>
                            <p className="text-sm text-gray-700">{round.whyItMatters}</p>
                          </div>
                          
                          <div>
                            <p className="text-xs font-medium text-gray-500 mb-2">Focus areas:</p>
                            <div className="flex flex-wrap gap-2">
                              {round.focusAreas.map((area, areaIdx) => (
                                <span 
                                  key={areaIdx}
                                  className="text-xs bg-white border border-gray-200 px-2 py-1 rounded text-gray-600"
                                >
                                  {area}
                                </span>
                              ))}
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Action Next Box */}
          <Card className="bg-gradient-to-r from-primary-50 to-white border-primary-200">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-primary">
                <AlertCircle className="w-5 h-5" />
                Action Next
              </CardTitle>
            </CardHeader>
            <CardContent>
              {getWeakSkills().length > 0 ? (
                <div className="space-y-4">
                  <div>
                    <h4 className="font-medium text-gray-900 mb-2">Top 3 Skills to Focus On:</h4>
                    <div className="flex flex-wrap gap-2">
                      {getWeakSkills().map((skill, idx) => (
                        <span 
                          key={idx}
                          className="px-3 py-1 bg-amber-100 text-amber-800 rounded-full text-sm font-medium"
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="flex items-center gap-4 pt-4 border-t border-primary-100">
                    <div className="flex-1">
                      <p className="text-sm text-gray-600">
                        Start your preparation with Day 1 of your personalized plan.
                      </p>
                    </div>
                    <button 
                      onClick={() => {
                        const planSection = document.getElementById('plan-section');
                        planSection?.scrollIntoView({ behavior: 'smooth' });
                      }}
                      className="flex items-center gap-2 bg-primary text-white px-4 py-2 rounded-lg hover:bg-primary-600 transition-colors"
                    >
                      <Play className="w-4 h-4" />
                      Start Day 1
                    </button>
                  </div>
                </div>
              ) : (
                <div className="text-center py-4">
                  <p className="text-green-700 font-medium mb-2">Excellent! You have marked all skills as known.</p>
                  <p className="text-gray-600 text-sm">Review your preparation plan and practice mock interviews.</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};
