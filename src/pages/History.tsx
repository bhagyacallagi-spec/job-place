import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardHeader } from '../components/ui/Card';
import { getHistoryWithStatus, deleteAnalysis } from '../utils/storage';
import type { StandardizedAnalysisEntry } from '../utils/schema';
import { 
  History, 
  Trash2, 
  Eye, 
  AlertTriangle,
  Calendar
} from 'lucide-react';

export const HistoryPage: React.FC = () => {
  const navigate = useNavigate();
  const [history, setHistory] = React.useState<StandardizedAnalysisEntry[]>([]);
  const [hasCorrupted, setHasCorrupted] = React.useState(false);

  React.useEffect(() => {
    const result = getHistoryWithStatus();
    setHistory(result.entries);
    setHasCorrupted(result.hasCorrupted);
  }, []);

  const handleView = (result: StandardizedAnalysisEntry) => {
    // Convert to AnalysisResult format for compatibility
    const convertedResult = {
      ...result,
      readinessScore: result.finalScore,
      extractedSkills: {
        coreCS: result.extractedSkills.coreCS,
        languages: result.extractedSkills.languages,
        web: result.extractedSkills.web,
        data: result.extractedSkills.data,
        cloudDevOps: result.extractedSkills.cloud,
        testing: result.extractedSkills.testing
      }
    };
    navigate('/results', { state: { result: convertedResult } });
  };

  const handleDelete = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    deleteAnalysis(id);
    const result = getHistoryWithStatus();
    setHistory(result.entries);
    setHasCorrupted(result.hasCorrupted);
  };

  const getTotalSkills = (skills: StandardizedAnalysisEntry['extractedSkills']) => {
    return Object.values(skills).reduce((acc, arr) => acc + arr.length, 0);
  };

  return (
    <div className="max-w-6xl mx-auto">
      <div className="mb-8">
        <h2 className="text-2xl font-bold text-gray-900 mb-2 flex items-center gap-2">
          <History className="w-6 h-6 text-primary" />
          Analysis History
        </h2>
        <p className="text-gray-600">
          View your previous job description analyses and preparation plans.
        </p>
      </div>

      {/* Corrupted entry warning */}
      {hasCorrupted && (
        <div className="mb-6 p-4 bg-amber-50 border border-amber-200 rounded-lg flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <div>
            <p className="text-sm text-amber-800">
              One saved entry couldn't be loaded. Create a new analysis.
            </p>
          </div>
        </div>
      )}

      {history.length === 0 ? (
        <Card>
          <CardContent className="text-center py-12">
            <History className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No history yet</h3>
            <p className="text-gray-500 mb-6">
              Analyze your first job description to see it here.
            </p>
            <button
              onClick={() => navigate('/dashboard/analyze')}
              className="bg-primary text-white px-6 py-2 rounded-lg hover:bg-primary-600 transition-colors"
            >
              Analyze a JD
            </button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {history.map((item) => (
            <Card 
              key={item.id} 
              className="cursor-pointer hover:shadow-lg transition-shadow"
              onClick={() => handleView(item)}
            >
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="font-semibold text-gray-900 line-clamp-1">
                      {item.company || 'Unknown Company'}
                    </h3>
                    <p className="text-sm text-gray-500 line-clamp-1">
                      {item.role || 'Unknown Role'}
                    </p>
                  </div>
                  <button
                    onClick={(e) => handleDelete(item.id, e)}
                    className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {/* Score */}
                  <div className="flex items-center gap-3">
                    <div 
                      className="w-12 h-12 rounded-full flex items-center justify-center text-sm font-bold"
                      style={{
                        backgroundColor: item.finalScore >= 70 ? '#DCFCE7' : item.finalScore >= 50 ? '#FEF3C7' : '#FEE2E2',
                        color: item.finalScore >= 70 ? '#166534' : item.finalScore >= 50 ? '#92400E' : '#991B1B',
                      }}
                    >
                      {item.finalScore}
                    </div>
                    <div>
                      <p className="text-xs text-gray-500">Readiness Score</p>
                      <p className="text-sm font-medium text-gray-700">
                        {getTotalSkills(item.extractedSkills)} skills detected
                      </p>
                    </div>
                  </div>

                  {/* Meta info */}
                  <div className="flex items-center gap-4 text-sm text-gray-500 pt-3 border-t border-gray-100">
                    <span className="flex items-center gap-1">
                      <Calendar className="w-4 h-4" />
                      {new Date(item.createdAt).toLocaleDateString()}
                    </span>
                    <span className="flex items-center gap-1">
                      <Eye className="w-4 h-4" />
                      View
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};
