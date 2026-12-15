import React, { useState } from 'react';
import {
  ChevronLeft, UserPlus, Search, Users, Coins, Award,
  AlertCircle, CheckCircle2, Calendar, MinusCircle, PlusCircle
} from 'lucide-react';
import { useSwipeBack } from '../hooks/useSwipeBack';
import { request } from '../services/api';

interface NovemberCampaignProps {
  onBack: () => void;
}

interface CampaignStage {
  stage: number;
  goldRequired: number;
  inviteRequired: number;
  reward: number;
  achieved: boolean;
}

interface CampaignProgress {
  inviteCount: number;
  stages: CampaignStage[];
  ended: boolean;
}

const DEFAULT_STAGES: CampaignStage[] = [
  { stage: 1, goldRequired: 500, inviteRequired: 3, reward: 300, achieved: false },
  { stage: 2, goldRequired: 1000, inviteRequired: 5, reward: 500, achieved: false },
  { stage: 3, goldRequired: 2000, inviteRequired: 10, reward: 1500, achieved: false },
  { stage: 4, goldRequired: 3000, inviteRequired: 20, reward: 4000, achieved: false }
];

const NovemberCampaign: React.FC<NovemberCampaignProps> = ({ onBack }) => {
  const swipeRef = useSwipeBack({ onBack });

  const [idType, setIdType] = useState<'employeeId' | 'userId'>('employeeId');
  const [identifier, setIdentifier] = useState('');
  const [operation, setOperation] = useState<'add' | 'subtract'>('add');
  const [count, setCount] = useState('1');
  const [inviteeId, setInviteeId] = useState('');
  const [inviteeName, setInviteeName] = useState('');

  const [progress, setProgress] = useState<CampaignProgress | null>(null);
  const [queryLoading, setQueryLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const getTarget = () => {
    const value = identifier.trim();
    if (!value) return null;
    return {
      query: `${idType}=${encodeURIComponent(value)}`,
      body: { [idType]: value } as Record<string, string>
    };
  };

  const parsePositiveInt = (value: string) => {
    const num = Number(value);
    if (!Number.isInteger(num) || num <= 0) return null;
    return num;
  };

  const resetOnIdentifierChange = () => {
    setProgress(null);
    setFeedback(null);
  };

  const handleQuery = async () => {
    const target = getTarget();
    if (!target) {
      setFeedback({ type: 'error', text: '请输入员工号或用户ID' });
      return;
    }
    setQueryLoading(true);
    setFeedback(null);
    try {
      const data = await request<CampaignProgress>(
        `/campaign/november/status?${target.query}`,
        { method: 'GET' },
        8000
      );
      setProgress(data);
    } catch (err) {
      setProgress(null);
      setFeedback({ type: 'error', text: err instanceof Error ? err.message : '查询失败' });
    } finally {
      setQueryLoading(false);
    }
  };

  const handleSubmit = async () => {
    const target = getTarget();
    if (!target) {
      setFeedback({ type: 'error', text: '请输入员工号或用户ID' });
      return;
    }
    const parsedCount = parsePositiveInt(count);
    if (parsedCount === null) {
      setFeedback({ type: 'error', text: '人数必须为正整数' });
      return;
    }

    setActionLoading(true);
    setFeedback(null);
    try {
      const endpoint = operation === 'add'
        ? '/campaign/november/invite/add'
        : '/campaign/november/invite/subtract';
      const body = operation === 'add'
        ? {
            ...target.body,
            inviteeId: inviteeId.trim() || undefined,
            inviteeName: inviteeName.trim() || undefined,
            count: parsedCount
          }
        : { ...target.body, count: parsedCount };

      const data = await request<CampaignProgress>(
        endpoint,
        { method: 'POST', body: JSON.stringify(body) },
        8000
      );
      setProgress(data);
      setFeedback({
        type: 'success',
        text: operation === 'add'
          ? `邀请人数已增加，当前累计 ${data.inviteCount} 人`
          : `邀请人数已扣减，当前累计 ${data.inviteCount} 人`
      });
      setCount('1');
      setInviteeId('');
      setInviteeName('');
    } catch (err) {
      setFeedback({ type: 'error', text: err instanceof Error ? err.message : '提交失败' });
    } finally {
      setActionLoading(false);
    }
  };

  const stages = progress?.stages && progress.stages.length > 0 ? progress.stages : DEFAULT_STAGES;
  const isAdd = operation === 'add';

  return (
    <div ref={swipeRef} className="min-h-screen bg-[#F9FAFB] animate-in slide-in-from-right duration-300">
      <header className="sticky top-0 bg-white z-40 px-4 py-4 flex items-center border-b border-gray-100">
        <button onClick={onBack} className="p-2 -ml-2 text-gray-400 active:text-gray-900">
          <ChevronLeft size={24} />
        </button>
        <h1 className="flex-1 text-center font-bold text-gray-900 mr-8">拉新活动管理</h1>
      </header>

      <div className="p-4 space-y-4">
        {/* 活动概览 */}
        <div className="bg-gradient-to-br from-[#1E40AF] to-indigo-600 rounded-2xl p-5 text-white">
          <div className="flex items-center space-x-2 mb-2">
            <UserPlus size={20} />
            <span className="text-base font-bold">11月拉新裂变活动</span>
          </div>
          <p className="text-xs opacity-80 flex items-center">
            <Calendar size={12} className="mr-1" />
            2026-11-01 00:00 ~ 2026-11-30 23:59（北京时间）
          </p>
          <p className="text-[11px] opacity-70 mt-2">金币收入与有效邀请人数同时满足，方可达成对应阶段奖金</p>
        </div>

        {feedback && (
          <div className={`rounded-xl p-3 flex items-start space-x-2 border ${
            feedback.type === 'success'
              ? 'bg-green-50 border-green-200'
              : 'bg-red-50 border-red-200'
          }`}>
            {feedback.type === 'success' ? (
              <CheckCircle2 size={16} className="text-green-500 mt-0.5 flex-shrink-0" />
            ) : (
              <AlertCircle size={16} className="text-red-500 mt-0.5 flex-shrink-0" />
            )}
            <span className={`text-xs ${feedback.type === 'success' ? 'text-green-600' : 'text-red-600'}`}>
              {feedback.text}
            </span>
          </div>
        )}

        {/* 邀请人数录入 */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4">
          <h2 className="text-sm font-bold text-gray-900 flex items-center mb-1">
            <UserPlus size={16} className="mr-1 text-[#1E40AF]" />
            邀请人数录入
          </h2>
          <p className="text-[10px] text-gray-400 mb-3">填写员工号后，直接增加或扣减邀请人数</p>

          {/* 员工号 / 用户ID */}
          <div className="grid grid-cols-2 gap-1 bg-gray-100 rounded-lg p-1 mb-2">
            <button
              onClick={() => {
                setIdType('employeeId');
                resetOnIdentifierChange();
              }}
              className={`py-1.5 text-xs font-bold rounded-md transition-all ${
                idType === 'employeeId' ? 'bg-white text-[#1E40AF] shadow-sm' : 'text-gray-500'
              }`}
            >
              员工号
            </button>
            <button
              onClick={() => {
                setIdType('userId');
                resetOnIdentifierChange();
              }}
              className={`py-1.5 text-xs font-bold rounded-md transition-all ${
                idType === 'userId' ? 'bg-white text-[#1E40AF] shadow-sm' : 'text-gray-500'
              }`}
            >
              用户ID
            </button>
          </div>

          <div className="flex space-x-2">
            <input
              type="text"
              value={identifier}
              onChange={(e) => {
                setIdentifier(e.target.value);
                resetOnIdentifierChange();
              }}
              placeholder={idType === 'employeeId' ? '请输入员工号，如 8202' : '请输入用户ID'}
              className="flex-1 px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#1E40AF]"
            />
            <button
              onClick={handleQuery}
              disabled={queryLoading}
              className={`px-3 rounded-xl text-xs font-bold flex items-center space-x-1 ${
                queryLoading ? 'bg-gray-200 text-gray-400' : 'bg-blue-50 text-[#1E40AF] active:bg-blue-100'
              }`}
            >
              <Search size={14} />
              <span>{queryLoading ? '查询中' : '查询'}</span>
            </button>
          </div>

          {/* 操作类型 */}
          <label className="block text-[10px] font-bold text-gray-500 mt-3 mb-1">操作类型</label>
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={() => setOperation('add')}
              className={`py-2.5 text-xs font-bold rounded-xl border flex items-center justify-center space-x-1 transition-all ${
                isAdd
                  ? 'bg-green-500 border-green-500 text-white'
                  : 'bg-white border-gray-200 text-gray-500'
              }`}
            >
              <PlusCircle size={15} />
              <span>增加邀请人数</span>
            </button>
            <button
              onClick={() => setOperation('subtract')}
              className={`py-2.5 text-xs font-bold rounded-xl border flex items-center justify-center space-x-1 transition-all ${
                !isAdd
                  ? 'bg-orange-500 border-orange-500 text-white'
                  : 'bg-white border-gray-200 text-gray-500'
              }`}
            >
              <MinusCircle size={15} />
              <span>扣减邀请人数</span>
            </button>
          </div>

          {/* 人数 */}
          <div className="mt-3">
            <label className="block text-[10px] font-bold text-gray-500 mb-1">
              {isAdd ? '本次增加人数' : '本次扣减人数'}
            </label>
            <input
              type="number"
              min="1"
              step="1"
              value={count}
              onChange={(e) => setCount(e.target.value)}
              className="w-full px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#1E40AF]"
            />
          </div>

          {/* 被邀请人信息（仅增加时填写） */}
          {isAdd && (
            <div className="grid grid-cols-2 gap-2 mt-3">
              <div>
                <label className="block text-[10px] font-bold text-gray-500 mb-1">被邀请人ID（选填）</label>
                <input
                  type="text"
                  value={inviteeId}
                  onChange={(e) => setInviteeId(e.target.value)}
                  placeholder="inviteeId"
                  className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-[#1E40AF]"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-gray-500 mb-1">被邀请人姓名（选填）</label>
                <input
                  type="text"
                  value={inviteeName}
                  onChange={(e) => setInviteeName(e.target.value)}
                  placeholder="如 张三"
                  className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-[#1E40AF]"
                />
              </div>
            </div>
          )}

          <button
            onClick={handleSubmit}
            disabled={actionLoading}
            className={`w-full mt-3 py-2.5 text-sm font-bold rounded-xl text-white transition-all ${
              actionLoading
                ? 'bg-gray-300 cursor-not-allowed'
                : isAdd
                  ? 'bg-green-500 active:scale-95'
                  : 'bg-orange-500 active:scale-95'
            }`}
          >
            {actionLoading ? '提交中...' : isAdd ? '确认增加' : '确认扣减'}
          </button>
        </div>

        {/* 活动进度 */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4">
          <div className="flex items-start justify-between mb-3">
            <div>
              <div className="text-[10px] text-gray-400 font-bold">当前有效邀请人数</div>
              {progress ? (
                <div className="text-3xl font-black text-[#1E40AF]">
                  {progress.inviteCount}
                  <span className="text-xs font-bold text-gray-400 ml-1">人</span>
                </div>
              ) : (
                <div className="text-3xl font-black text-gray-300">—</div>
              )}
            </div>
            {progress ? (
              <span className={`text-[10px] font-bold px-2 py-1 rounded-full ${
                progress.ended ? 'bg-gray-100 text-gray-500' : 'bg-green-100 text-green-600'
              }`}>
                {progress.ended ? '活动已结束' : '进行中'}
              </span>
            ) : (
              <span className="text-[10px] text-gray-400">填写员工号后点击查询</span>
            )}
          </div>

          <div className="space-y-2">
            {stages.map((st) => (
              <div
                key={st.stage}
                className={`rounded-xl border p-3 ${
                  st.achieved && progress ? 'bg-green-50 border-green-200' : 'bg-gray-50 border-gray-100'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-gray-800 flex items-center">
                    <Award size={13} className={`mr-1 ${st.achieved && progress ? 'text-green-500' : 'text-gray-400'}`} />
                    阶段 {st.stage}
                  </span>
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                    !progress
                      ? 'bg-gray-200 text-gray-500'
                      : st.achieved
                        ? 'bg-green-100 text-green-600'
                        : 'bg-gray-200 text-gray-500'
                  }`}>
                    {!progress ? '—' : st.achieved ? '已达成' : '未达成'}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-2 mt-2 text-[10px]">
                  <div>
                    <div className="text-gray-400">金币收入要求</div>
                    <div className="font-bold text-gray-700 flex items-center mt-0.5">
                      <Coins size={11} className="mr-0.5 text-yellow-500" />
                      {st.goldRequired} 元
                    </div>
                  </div>
                  <div>
                    <div className="text-gray-400">邀请人数要求</div>
                    <div className="font-bold text-gray-700 flex items-center mt-0.5">
                      <Users size={11} className="mr-0.5 text-blue-500" />
                      {st.inviteRequired} 人
                    </div>
                  </div>
                  <div>
                    <div className="text-gray-400">阶段奖金</div>
                    <div className="font-bold text-green-600 mt-0.5">{st.reward} 元</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* 规则说明 */}
        <div className="bg-blue-50 rounded-2xl p-4 border border-blue-100">
          <h3 className="text-sm font-bold text-blue-800 mb-2 flex items-center space-x-2">
            <AlertCircle size={16} />
            <span>使用说明</span>
          </h3>
          <ul className="text-xs text-blue-600 space-y-1.5">
            <li>• 达成条件：本月金币收入与有效邀请人数同时满足</li>
            <li>• 邀请人数由超管手动累加/扣减，重复增加会持续累加</li>
            <li>• 填写被邀请人ID后，有效新用户判定为异步执行，不影响本次结果</li>
            <li>• 每次增加/扣减都会生成一条邀请操作记录</li>
            <li>• 奖金由财务次月随工资发放，本页面仅展示达成状态</li>
            <li>• 2026-12-01 00:00 后活动结束</li>
          </ul>
        </div>
      </div>
    </div>
  );
};

export default NovemberCampaign;
