import React, { useState, useEffect } from 'react';
import { 
  Users, Target, ToggleLeft, ToggleRight, Wallet, ChevronRight,
  UserPlus, Settings, TrendingUp, TrendingDown, Plus, ChevronLeft, Info, Check, Smartphone, AlertCircle, DollarSign, Award, Gift
} from 'lucide-react';
import { request } from '../services/api';
import { authService } from '../services/authService';
import { UserRole } from '../types';
import AccountManagement from './AccountManagement';
import WeeklyTargetManagement from './DailyTargetManagement';
import WithdrawalManagement from './WithdrawalManagement';
import RedPacketManagement from './RedPacketManagement';
import DeviceLimitManagement from './DeviceLimitManagement';
import LotteryManagement from './LotteryManagement';
import VerificationManagement from './VerificationManagement';
import GoldAdjustment from './GoldAdjustment';
import GoldAdjustmentToday from './GoldAdjustmentToday';
import WelfareLotteryManagement from './WelfareLotteryManagement';
import GroupLeaderLevelConfigManagement from './GroupLeaderLevelConfigManagement';
import ECPMChangeRecord from './ECPMChangeRecord';
import DownloadConfig from './DownloadConfig';
import DailyGuarantee from './DailyGuarantee';
import NovemberCampaign from './NovemberCampaign';

interface ManagementProps {}

const Management: React.FC<ManagementProps> = () => {
  const [activePage, setActivePage] = useState<'main' | 'account' | 'target' | 'withdrawal' | 'deduction-history' | 'commission' | 'red-packet' | 'device-limit' | 'lottery' | 'verification' | 'gold-adjustment' | 'gold-adjustment-today' | 'daily-guarantee' | 'november-campaign' | 'welfare-lottery' | 'welfare-withdraw' | 'level-config' | 'ecpm-record' | 'download-config'>('main');
  const [withdrawEnabled, setWithdrawEnabled] = useState(false);
  const [loading, setLoading] = useState(false);
  const [showDeductionModal, setShowDeductionModal] = useState(false);
  const [deductionRate, setDeductionRate] = useState('');
  const [deductionHistory, setDeductionHistory] = useState<any[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [systemStatus, setSystemStatus] = useState<'正常' | '异常' | '检查中'>('检查中');
  const [statusLoading, setStatusLoading] = useState(true);
  const [pendingWithdrawals, setPendingWithdrawals] = useState(0);
  const [withdrawalLoading, setWithdrawalLoading] = useState(false);
  const [welfarePendingWithdrawals, setWelfarePendingWithdrawals] = useState(0);
  const [welfareWithdrawalLoading, setWelfareWithdrawalLoading] = useState(false);
  const [commissionRate, setCommissionRate] = useState(0.5);
  const [commissionLoading, setCommissionLoading] = useState(false);
  const [tempRate, setTempRate] = useState<string>('50');
  const [showSuccess, setShowSuccess] = useState(false);

  // csj（穿山甲）分成比例：独立配置，默认 0.2
  const [csjCommissionRate, setCsjCommissionRate] = useState(0.2);
  const [csjCommissionLoading, setCsjCommissionLoading] = useState(false);
  const [tempCsjRate, setTempCsjRate] = useState<string>('20');
  const [showCsjSuccess, setShowCsjSuccess] = useState(false);

  useEffect(() => {
    if (activePage === 'deduction-history') {
      fetchDeductionHistory();
    }
    // 当从提现管理页面返回时，刷新待处理数量
    if (activePage === 'main') {
      fetchPendingWithdrawals();
      fetchWelfarePendingWithdrawals();
    }
  }, [activePage]);

  const fetchWithdrawStatus = async () => {
    try {
      const token = localStorage.getItem('admin_token');
      const response = await fetch('https://wfqmaepvjkdd.sealoshzh.site/api/settings/withdraw-status', {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        }
      });
      const result = await response.json();
      if (result.success) {
        setWithdrawEnabled(result.enabled ?? false);
      }
    } catch (error) {
      console.error('Error fetching withdraw status:', error);
    }
  };

  useEffect(() => {
    fetchWithdrawStatus();
    fetchSystemStatus();
    fetchPendingWithdrawals();
    fetchWelfarePendingWithdrawals();
    fetchCommissionRate();
    fetchCsjCommissionRate();
  }, []);

  const fetchPendingWithdrawals = async () => {
    setWithdrawalLoading(true);
    try {
      const token = localStorage.getItem('admin_token');
      const response = await fetch('https://wfqmaepvjkdd.sealoshzh.site/api/withdraw/admin/list', {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        }
      });
      console.log('Withdrawal API response status:', response.status);
      const result = await response.json();
      console.log('Withdrawal API response:', result);
      if (result.success && result.data?.list) {
        const pendingCount = result.data.list.filter((item: any) => item.status === 0).length;
        console.log('Pending withdrawals count:', pendingCount);
        setPendingWithdrawals(pendingCount);
      } else {
        console.log('API response not successful:', result);
      }
    } catch (error) {
      console.error('Error fetching pending withdrawals:', error);
    } finally {
      setWithdrawalLoading(false);
    }
  };

  const fetchWelfarePendingWithdrawals = async () => {
    setWelfareWithdrawalLoading(true);
    try {
      const token = localStorage.getItem('admin_token');
      const response = await fetch('https://wfqmaepvjkdd.sealoshzh.site/api/welfare/admin/withdraw/list', {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        }
      });
      const result = await response.json();
      if (result.success && result.data?.withdrawals) {
        const pendingCount = result.data.withdrawals.filter((item: any) => item.status === 'processing').length;
        setWelfarePendingWithdrawals(pendingCount);
      }
    } catch (error) {
      console.error('Error fetching welfare pending withdrawals:', error);
    } finally {
      setWelfareWithdrawalLoading(false);
    }
  };

  const fetchSystemStatus = async () => {
    setStatusLoading(true);
    try {
      const token = localStorage.getItem('admin_token');
      const response = await fetch('https://wfqmaepvjkdd.sealoshzh.site/api/health', {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        }
      });
      const result = await response.json();
      if (result.success && result.status === 'healthy') {
        setSystemStatus('正常');
      } else {
        setSystemStatus('异常');
      }
    } catch (error) {
      console.error('Error fetching system status:', error);
      setSystemStatus('异常');
    } finally {
      setStatusLoading(false);
    }
  };

  const toggleWithdraw = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('admin_token');
      const newStatus = !withdrawEnabled;
      const response = await fetch('https://wfqmaepvjkdd.sealoshzh.site/api/settings/withdraw-status', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ enabled: newStatus })
      });
      const result = await response.json();
      if (result.success) {
        setWithdrawEnabled(newStatus);
      }
    } catch (error) {
      console.error('Error toggling withdraw:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleGoldDeduction = async () => {
    const rate = parseFloat(deductionRate);
    if (isNaN(rate) || rate <= 0 || rate > 100) {
      alert('请输入有效的核减率（0-100）');
      return;
    }

    setLoading(true);
    try {
      const token = localStorage.getItem('admin_token');
      const response = await fetch('https://wfqmaepvjkdd.sealoshzh.site/api/gold/deduct', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ deductionRate: rate / 100 })
      });
      const result = await response.json();
      if (result.success) {
        alert('核减成功！');
        setShowDeductionModal(false);
        setDeductionRate('');
        if (activePage === 'deduction-history') {
          fetchDeductionHistory();
        }
      } else {
        alert('核减失败：' + (result.message || '未知错误'));
      }
    } catch (error) {
      console.error('Error deducting gold:', error);
      alert('核减失败：网络错误');
    } finally {
      setLoading(false);
    }
  };

  const fetchCommissionRate = async () => {
    try {
      const token = localStorage.getItem('admin_token');
      const response = await fetch('https://wfqmaepvjkdd.sealoshzh.site/api/settings/commission-rate', {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        }
      });
      const result = await response.json();
      if (result.success) {
        setCommissionRate(result.rate);
        setTempRate(Number((result.rate * 100).toFixed(4)).toString());
      }
    } catch (error) {
      console.error('Error fetching commission rate:', error);
    }
  };

  const fetchCsjCommissionRate = async () => {
    try {
      const token = localStorage.getItem('admin_token');
      const response = await fetch('https://wfqmaepvjkdd.sealoshzh.site/api/settings/csj-commission-rate', {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        }
      });
      const result = await response.json();
      if (result.success) {
        const rate = typeof result.rate === 'number' ? result.rate : 0.2;
        setCsjCommissionRate(rate);
        setTempCsjRate(Number((rate * 100).toFixed(4)).toString());
      }
    } catch (error) {
      console.error('Error fetching csj commission rate:', error);
    }
  };

  const updateCsjCommissionRate = async (newRate: number) => {
    setCsjCommissionLoading(true);
    try {
      const token = localStorage.getItem('admin_token');
      const response = await fetch('https://wfqmaepvjkdd.sealoshzh.site/api/settings/csj-commission-rate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ rate: newRate })
      });
      const result = await response.json();
      if (result.success) {
        setCsjCommissionRate(newRate);
        setTempCsjRate(Number((newRate * 100).toFixed(4)).toString());
        return true;
      } else {
        throw new Error(result.message || '设置失败');
      }
    } catch (error) {
      console.error('Error updating csj commission rate:', error);
      throw error;
    } finally {
      setCsjCommissionLoading(false);
    }
  };

  const updateCommissionRate = async (newRate: number) => {
    setCommissionLoading(true);
    try {
      const token = localStorage.getItem('admin_token');
      const response = await fetch('https://wfqmaepvjkdd.sealoshzh.site/api/settings/commission-rate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ rate: newRate })
      });
      const result = await response.json();
      if (result.success) {
        setCommissionRate(newRate);
        setTempRate(Number((newRate * 100).toFixed(4)).toString());
        return true;
      } else {
        throw new Error(result.message || '设置失败');
      }
    } catch (error) {
      console.error('Error updating commission rate:', error);
      throw error;
    } finally {
      setCommissionLoading(false);
    }
  };

  const fetchDeductionHistory = async () => {
    setHistoryLoading(true);
    try {
      const token = localStorage.getItem('admin_token');
      const response = await fetch('https://wfqmaepvjkdd.sealoshzh.site/api/gold/deduct/history', {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        }
      });
      const result = await response.json();
      if (result.success) {
        setDeductionHistory(result.data || []);
      }
    } catch (error) {
      console.error('Error fetching deduction history:', error);
    } finally {
      setHistoryLoading(false);
    }
  };

  useEffect(() => {
    if (activePage === 'commission') {
      setTempRate(Number((commissionRate * 100).toFixed(4)).toString());
      setTempCsjRate(Number((csjCommissionRate * 100).toFixed(4)).toString());
    }
  }, [activePage, commissionRate, csjCommissionRate]);

  if (activePage === 'account') {
    return <AccountManagement onBack={() => setActivePage('main')} />;
  }

  if (activePage === 'target') {
    return <WeeklyTargetManagement onBack={() => setActivePage('main')} />;
  }

  if (activePage === 'withdrawal') {
    return <WithdrawalManagement onBack={() => setActivePage('main')} />;
  }

  if (activePage === 'deduction-history') {
    return (
      <div className="min-h-screen bg-[#F9FAFB] animate-in fade-in duration-300">
        <header className="sticky top-0 bg-white z-40 px-4 py-4 border-b border-gray-100">
          <div className="flex items-center justify-between">
            <h1 className="text-xl font-bold text-gray-900 flex items-center">
              <TrendingUp className="text-[#1E40AF] mr-2" size={24} />
              上月金币核减
            </h1>
            <button
              onClick={() => setActivePage('main')}
              className="px-3 py-1.5 bg-gray-50 text-gray-600 text-sm font-bold rounded-xl flex items-center space-x-1"
            >
              <ChevronLeft size={16} />
              <span>返回</span>
            </button>
          </div>
        </header>

        <div className="p-4 space-y-4">
          {/* 核减记录 */}
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-gray-900">核减操作记录</h2>
              <button
                onClick={() => setShowDeductionModal(true)}
                className="px-4 py-1.5 bg-[#1E40AF] text-white text-sm font-bold rounded-xl flex items-center space-x-1"
              >
                <Plus size={14} />
                <span>新增核减</span>
              </button>
            </div>
            
            {historyLoading ? (
              <div className="text-center py-10 text-gray-400">加载中...</div>
            ) : deductionHistory.length === 0 ? (
              <div className="text-center py-10 text-gray-400">
                <TrendingUp size={40} className="mx-auto mb-2 opacity-20" />
                <p className="text-sm">暂无核减记录</p>
                <p className="text-xs text-gray-400 mt-2">点击右上角"新增核减"按钮发起核减操作</p>
              </div>
            ) : (
              <div className="space-y-3">
                {deductionHistory.map((record, index) => (
                  <div key={record._id || index} className="border-b border-gray-100 pb-3 last:border-0 last:pb-0">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-sm font-bold text-gray-900">核减操作</span>
                      <span className="text-xs text-gray-400">
                        {new Date(record.createdAt).toLocaleString('zh-CN')}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-xs text-gray-600">
                      <div>
                        <span className="text-gray-400">核减率：</span>
                        <span className="font-medium">{record.deductionRate * 100}%</span>
                      </div>
                      <div>
                        <span className="text-gray-400">影响用户数：</span>
                        <span className="font-medium">{record.affectedUsers || 0}</span>
                      </div>
                      <div>
                        <span className="text-gray-400">操作人：</span>
                        <span className="font-medium">{record.operator || '系统'}</span>
                      </div>
                      <div>
                        <span className="text-gray-400">状态：</span>
                        <span className={`font-medium ${
                          record.status === 'success' ? 'text-green-500' : 'text-red-500'
                        }`}>
                          {record.status === 'success' ? '成功' : '失败'}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* 金币核减模态框 */}
        {showDeductionModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-2xl p-6 max-w-md w-full mx-4">
              <h3 className="text-lg font-bold text-gray-900 mb-4">上月金币核减</h3>
              <p className="text-sm text-gray-500 mb-4">请输入核减率（百分比），所有用户上月累计金币将更新为：上月累计金币 × 核减率</p>
              
              <div className="mb-4">
                <label className="block text-xs font-bold text-gray-700 mb-1">核减率 (%)</label>
                <div className="relative">
                  <input
                    type="number"
                    value={deductionRate}
                    onChange={(e) => setDeductionRate(e.target.value)}
                    placeholder="例如：5"
                    min="0"
                    max="100"
                    step="0.1"
                    disabled={loading}
                    className="w-full px-4 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#1E40AF]"
                  />
                  <div className="absolute right-4 top-1/2 transform -translate-y-1/2 text-gray-400 text-sm">%</div>
                </div>
              </div>
              
              <div className="flex space-x-3">
                <button
                  onClick={() => {
                    setShowDeductionModal(false);
                    setDeductionRate('');
                  }}
                  disabled={loading}
                  className={`flex-1 py-2 text-sm font-bold rounded-xl transition-all ${
                    loading ? 'bg-gray-100 text-gray-300 cursor-not-allowed' : 'bg-gray-50 text-gray-600 hover:bg-gray-100'
                  }`}
                >
                  取消
                </button>
                <button
                  onClick={handleGoldDeduction}
                  disabled={loading}
                  className={`flex-1 py-2 text-sm font-bold rounded-xl transition-all ${
                    loading ? 'bg-blue-100 text-blue-300 cursor-not-allowed' : 'bg-[#1E40AF] text-white hover:bg-blue-700'
                  }`}
                >
                  {loading ? '处理中...' : '确认核减'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  if (activePage === 'commission') {
    const handleSave = async () => {
      if (!tempRate || tempRate.trim() === '') {
        alert('请输入分成比例');
        return;
      }
      
      const rate = parseFloat(tempRate);
      if (isNaN(rate) || rate < 0 || rate > 100) {
        alert('请输入有效的分成比例（0-100）');
        return;
      }
      
      try {
        await updateCommissionRate(rate / 100);
        setShowSuccess(true);
        setTimeout(() => setShowSuccess(false), 2000);
      } catch (error) {
        console.error('Save error:', error);
        const errorMessage = error instanceof Error ? error.message : '设置失败，请稍后重试';
        alert('设置失败：' + errorMessage);
      }
    };
    
    return (
      <div className="min-h-screen bg-[#F9FAFB] animate-in fade-in duration-300">
        <header className="sticky top-0 bg-white z-40 px-4 py-4 border-b border-gray-100">
          <div className="flex items-center justify-between">
            <h1 className="text-xl font-bold text-gray-900 flex items-center">
              <TrendingUp className="text-[#1E40AF] mr-2" size={24} />
              用户分成设置
            </h1>
            <button
              onClick={() => setActivePage('main')}
              className="px-3 py-1.5 bg-gray-50 text-gray-600 text-sm font-bold rounded-xl flex items-center space-x-1"
            >
              <ChevronLeft size={16} />
              <span>返回</span>
            </button>
          </div>
        </header>

        <div className="p-4 space-y-4">
          {/* 通用分成比例（其他平台） */}
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-gray-900">通用分成比例</h2>
              <span className="text-[10px] font-bold px-2 py-1 rounded-full bg-blue-100 text-[#1E40AF]">
                百度 / 快手 / 优量汇 等
              </span>
            </div>
            
            <div className="space-y-6">
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-2">当前分成比例</label>
                <div className="relative">
                  <input
                    type="number"
                    value={tempRate}
                    onChange={(e) => setTempRate(e.target.value)}
                    placeholder="例如：50"
                    min="0"
                    max="100"
                    step="0.1"
                    disabled={commissionLoading}
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#1E40AF]"
                  />
                  <div className="absolute right-4 top-1/2 transform -translate-y-1/2 text-gray-400 text-sm font-bold">%</div>
                </div>
                <p className="text-xs text-gray-500 mt-2">
                  影响百度/快手/优量汇等平台的广告分成，计算公式：
                  <br />
                  <span className="font-medium">用户获得金币 = 视频ECPM × 分成比例</span>
                </p>
              </div>
              
              <div className="flex space-x-3">
                <button
                  onClick={() => setTempRate(Number((commissionRate * 100).toFixed(4)).toString())}
                  disabled={commissionLoading}
                  className={`flex-1 py-3 text-sm font-bold rounded-xl transition-all ${commissionLoading ? 'bg-gray-100 text-gray-300 cursor-not-allowed' : 'bg-gray-50 text-gray-600 hover:bg-gray-100'}`}
                >
                  取消
                </button>
                <button
                  onClick={handleSave}
                  disabled={commissionLoading}
                  className={`flex-1 py-3 text-sm font-bold rounded-xl transition-all ${commissionLoading ? 'bg-blue-100 text-blue-300 cursor-not-allowed' : 'bg-[#1E40AF] text-white hover:bg-blue-700'}`}
                >
                  {commissionLoading ? '保存中...' : '保存设置'}
                </button>
              </div>
              
              {showSuccess && (
                <div className="mt-4 p-3 bg-green-50 text-green-600 text-sm font-medium rounded-xl flex items-center space-x-2">
                  <Check size={16} />
                  <span>设置保存成功！</span>
                </div>
              )}
            </div>
          </div>

          {/* csj 分成比例（穿山甲） */}
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-gray-900">csj 分成比例</h2>
              <span className="text-[10px] font-bold px-2 py-1 rounded-full bg-orange-100 text-orange-600">
                穿山甲专用
              </span>
            </div>

            <div className="space-y-6">
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-2">
                  当前 csj 分成比例
                  <span className="ml-2 text-[10px] text-gray-400 font-normal">（默认 20%）</span>
                </label>
                <div className="relative">
                  <input
                    type="number"
                    value={tempCsjRate}
                    onChange={(e) => setTempCsjRate(e.target.value)}
                    placeholder="例如：20"
                    min="0"
                    max="100"
                    step="0.1"
                    disabled={csjCommissionLoading}
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-orange-400"
                  />
                  <div className="absolute right-4 top-1/2 transform -translate-y-1/2 text-gray-400 text-sm font-bold">%</div>
                </div>
                <p className="text-xs text-gray-500 mt-2">
                  仅影响穿山甲平台（slotId 以 10 开头 / platform=csj 的流量），与上方通用分成互不影响。
                  <br />
                  <span className="font-medium">立即生效，历史数据不追溯</span>
                </p>
              </div>

              <div className="flex space-x-3">
                <button
                  onClick={() => setTempCsjRate(Number((csjCommissionRate * 100).toFixed(4)).toString())}
                  disabled={csjCommissionLoading}
                  className={`flex-1 py-3 text-sm font-bold rounded-xl transition-all ${csjCommissionLoading ? 'bg-gray-100 text-gray-300 cursor-not-allowed' : 'bg-gray-50 text-gray-600 hover:bg-gray-100'}`}
                >
                  取消
                </button>
                <button
                  onClick={async () => {
                    if (!tempCsjRate || tempCsjRate.trim() === '') {
                      alert('请输入分成比例');
                      return;
                    }
                    const rate = parseFloat(tempCsjRate);
                    if (isNaN(rate) || rate < 0 || rate > 100) {
                      alert('请输入有效的分成比例（0-100）');
                      return;
                    }
                    try {
                      await updateCsjCommissionRate(rate / 100);
                      setShowCsjSuccess(true);
                      setTimeout(() => setShowCsjSuccess(false), 2000);
                    } catch (error) {
                      const errorMessage = error instanceof Error ? error.message : '设置失败，请稍后重试';
                      alert('设置失败：' + errorMessage);
                    }
                  }}
                  disabled={csjCommissionLoading}
                  className={`flex-1 py-3 text-sm font-bold rounded-xl transition-all ${csjCommissionLoading ? 'bg-orange-100 text-orange-300 cursor-not-allowed' : 'bg-orange-500 text-white hover:bg-orange-600'}`}
                >
                  {csjCommissionLoading ? '保存中...' : '保存设置'}
                </button>
              </div>

              {showCsjSuccess && (
                <div className="mt-4 p-3 bg-green-50 text-green-600 text-sm font-medium rounded-xl flex items-center space-x-2">
                  <Check size={16} />
                  <span>csj 分成比例保存成功！</span>
                </div>
              )}
            </div>
          </div>
          
          <div className="bg-blue-50 rounded-2xl p-4 border border-blue-100">
            <h3 className="text-sm font-bold text-blue-800 mb-2 flex items-center space-x-2">
              <Info size={16} />
              <span>分成规则说明</span>
            </h3>
            <ul className="text-xs text-blue-600 space-y-2">
              <li>• <span className="font-bold text-[#1E40AF]">通用分成</span>：影响百度、快手、优量汇等平台，默认 50%</li>
              <li>• <span className="font-bold text-orange-500">csj 分成</span>：仅影响穿山甲（platform=csj 或 slotId 以 10 开头），默认 20%</li>
              <li>• 两套比例互不影响，历史数据不会变更</li>
              <li>• 设置后立即生效，不用重启服务</li>
            </ul>
          </div>
        </div>
      </div>
    );
  }

  if (activePage === 'red-packet') {
    return <RedPacketManagement onBack={() => setActivePage('main')} />;
  }

  if (activePage === 'device-limit') {
    return <DeviceLimitManagement onBack={() => setActivePage('main')} />;
  }

  if (activePage === 'lottery') {
    return <LotteryManagement onBack={() => setActivePage('main')} />;
  }

  if (activePage === 'welfare-lottery') {
    return <WelfareLotteryManagement onBack={() => setActivePage('main')} />;
  }

  if (activePage === 'verification') {
    return <VerificationManagement onBack={() => setActivePage('main')} />;
  }

  if (activePage === 'daily-guarantee') {
    return <DailyGuarantee onBack={() => setActivePage('main')} />;
  }

  if (activePage === 'november-campaign') {
    return <NovemberCampaign onBack={() => setActivePage('main')} />;
  }

  if (activePage === 'gold-adjustment') {
    return <GoldAdjustment onBack={() => setActivePage('main')} />;
  }

  if (activePage === 'gold-adjustment-today') {
    return <GoldAdjustmentToday onBack={() => setActivePage('main')} />;
  }

  if (activePage === 'welfare-withdraw') {
    return <WelfareLotteryManagement onBack={() => setActivePage('main')} initialSection="withdraw" />;
  }

  if (activePage === 'level-config') {
    return <GroupLeaderLevelConfigManagement onBack={() => setActivePage('main')} />;
  }

  if (activePage === 'ecpm-record') {
    return <ECPMChangeRecord onBack={() => setActivePage('main')} />;
  }

  if (activePage === 'download-config') {
    return <DownloadConfig onBack={() => setActivePage('main')} />;
  }

  const menuItems = [
    {
      id: 'account',
      icon: Users,
      title: '账号管理',
      description: '开设团队长账号和员工账号',
      color: 'text-blue-500',
      bg: 'bg-blue-50'
    },
    {
      id: 'ecpm-record',
      icon: TrendingUp,
      title: 'ECPM变化记录',
      description: '查看每10分钟ECPM均值及趋势',
      color: 'text-cyan-500',
      bg: 'bg-cyan-50'
    },
    {
      id: 'download-config',
      icon: Settings,
      title: '下载链接配置',
      description: '配置蓝奏云下载链接',
      color: 'text-orange-500',
      bg: 'bg-orange-50'
    },
    {
      id: 'commission',
      icon: TrendingUp,
      title: '用户分成设置',
      description: '设置用户金币分成比例',
      color: 'text-purple-500',
      bg: 'bg-purple-50'
    },
    {
      id: 'red-packet',
      icon: Wallet,
      title: '红包玩法管理',
      description: '管理红包配置和红包池',
      color: 'text-red-500',
      bg: 'bg-red-50'
    },
    {
      id: 'lottery',
      icon: Wallet,
      title: '幸运彩票管理',
      description: '管理彩票设置、奖金池和开奖',
      color: 'text-yellow-500',
      bg: 'bg-yellow-50'
    },
    {
      id: 'welfare-lottery',
      icon: Wallet,
      title: '福利抽奖管理',
      description: '管理奖品概率和提现申请',
      color: 'text-pink-500',
      bg: 'bg-pink-50'
    },
    {
      id: 'november-campaign',
      icon: UserPlus,
      title: '拉新活动管理',
      description: '管理11月拉新裂变活动邀请人数',
      color: 'text-rose-500',
      bg: 'bg-rose-50',
      superadminOnly: true
    },
    {
      id: 'daily-guarantee',
      icon: Gift,
      title: '保底福袋管理',
      description: '设置每日保底配置和发放记录',
      color: 'text-purple-500',
      bg: 'bg-purple-50'
    },
    {
      id: 'gold-adjustment-today',
      icon: TrendingUp,
      title: '今日金币调整',
      description: '手动增加用户今日金币记录',
      color: 'text-yellow-500',
      bg: 'bg-yellow-50'
    },
    {
      id: 'gold-adjustment',
      icon: Wallet,
      title: '月度金币调整',
      description: '调整用户月度金币数量',
      color: 'text-green-500',
      bg: 'bg-green-50'
    },
    {
      id: 'level-config',
      icon: Award,
      title: '职级管理',
      description: '配置组长各职级的分成比例和达标业绩',
      color: 'text-indigo-500',
      bg: 'bg-indigo-50',
      superadminOnly: true
    },
    {
      id: 'target',
      icon: Target,
      title: '每周目标管理',
      description: '设定周目标数据',
      color: 'text-green-500',
      bg: 'bg-green-50'
    },
    {
      id: 'device-limit',
      icon: Smartphone,
      title: '设备限制管理',
      description: '管理限制用户设备是否能正常匹配广告',
      color: 'text-gray-500',
      bg: 'bg-gray-50'
    },
    {
      id: 'verification',
      icon: Smartphone,
      title: '手机核销管理',
      description: '管理核销申请和统计数据',
      color: 'text-purple-500',
      bg: 'bg-purple-50'
    },
    {
      id: 'gold-deduction',
      icon: TrendingDown,
      title: '上月金币核减',
      description: '对所有用户上月累计金币进行核减',
      color: 'text-purple-500',
      bg: 'bg-purple-50'
    },
    {
      id: 'welfare-withdraw',
      icon: DollarSign,
      title: '福利钱包提现管理',
      description: '管理福利抽奖提现申请',
      color: 'text-cyan-500',
      bg: 'bg-cyan-50'
    },
    {
      id: 'withdrawal',
      icon: Wallet,
      title: '提现管理',
      description: '查看所有提现记录和数据',
      color: 'text-orange-500',
      bg: 'bg-orange-50'
    },
    {
      id: 'withdraw-toggle',
      icon: withdrawEnabled ? ToggleRight : ToggleLeft,
      title: '提现开关',
      description: withdrawEnabled ? '当前：已开启' : '当前：已关闭',
      color: withdrawEnabled ? 'text-green-500' : 'text-gray-400',
      bg: withdrawEnabled ? 'bg-green-50' : 'bg-gray-50',
      isToggle: true
    }
  ];

  // 根据角色过滤菜单项：职级管理和高管管理仅对 superadmin 可见
  // ⚠️ 不要用 useMemo——组件体内有大量 early return（activePage==='xxx' return 子页），
  //    放在 early return 之后的 useMemo 会触发 React "fewer hooks than expected" 白屏错误。
  const currentUser = authService.getCurrentUser();
  const roleStr = String(currentUser?.role);
  const isSuperAdmin = roleStr === 'superadmin' || roleStr === 'SUPER_ADMIN';
  const isAdminManager = roleStr === 'ADMIN_MANAGER';
  const hasSuperPrivilege = isSuperAdmin || isAdminManager;
  const filteredMenuItems = menuItems.filter(
    (item) => !((item as any).superadminOnly && !isSuperAdmin)
  );

  return (
    <div className="min-h-screen bg-[#F9FAFB] animate-in fade-in duration-300">
      <header className="sticky top-0 bg-white z-40 px-4 py-4 border-b border-gray-100">
        <h1 className="text-xl font-bold text-gray-900 flex items-center">
          <Settings className="text-[#1E40AF] mr-2" size={24} />
          管理中心
        </h1>
      </header>

      <div className="p-4 space-y-3">
        {filteredMenuItems.map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.id}
              onClick={() => {
                if (item.isToggle) {
                  toggleWithdraw();
                } else if (item.id === 'account') {
                  setActivePage('account');
                } else if (item.id === 'ecpm-record') {
                  setActivePage('ecpm-record');
                } else if (item.id === 'download-config') {
                  setActivePage('download-config');
                } else if (item.id === 'target') {
                  setActivePage('target');
                } else if (item.id === 'withdrawal') {
                  setActivePage('withdrawal');
                } else if (item.id === 'gold-deduction') {
                  setActivePage('deduction-history');
                } else if (item.id === 'commission') {
                  setActivePage('commission');
                } else if (item.id === 'red-packet') {
                  setActivePage('red-packet');
                } else if (item.id === 'device-limit') {
                  setActivePage('device-limit');
                } else if (item.id === 'lottery') {
                  setActivePage('lottery');
                } else if (item.id === 'welfare-lottery') {
                  setActivePage('welfare-lottery');
                } else if (item.id === 'level-config') {
                  setActivePage('level-config');
                } else if (item.id === 'verification') {
                  setActivePage('verification');
                } else if (item.id === 'daily-guarantee') {
                  setActivePage('daily-guarantee');
                } else if (item.id === 'november-campaign') {
                  setActivePage('november-campaign');
                } else if (item.id === 'gold-adjustment') {
                  setActivePage('gold-adjustment');
                } else if (item.id === 'gold-adjustment-today') {
                  setActivePage('gold-adjustment-today');
                } else if (item.id === 'welfare-withdraw') {
                  setActivePage('welfare-withdraw');
                }
              }}
              className={`bg-white rounded-2xl border border-gray-100 shadow-sm p-4 flex items-center justify-between cursor-pointer active:bg-gray-50 transition-all ${loading && item.isToggle ? 'opacity-50' : ''}`}
            >
              <div className="flex items-center space-x-4">
                <div className={`w-12 h-12 rounded-xl ${item.bg} flex items-center justify-center relative`}>
                  <Icon size={24} className={item.color} />
                  {(item.id === 'withdrawal' && pendingWithdrawals > 0) && (
                    <div className="absolute top-0 right-0 w-6 h-6 bg-red-500 text-white rounded-full flex items-center justify-center text-xs font-bold">
                      {pendingWithdrawals}
                    </div>
                  )}
                  {(item.id === 'welfare-withdraw' && welfarePendingWithdrawals > 0) && (
                    <div className="absolute top-0 right-0 w-6 h-6 bg-red-500 text-white rounded-full flex items-center justify-center text-xs font-bold">
                      {welfarePendingWithdrawals}
                    </div>
                  )}
                </div>
                <div>
                  <h3 className="text-sm font-bold text-gray-900">{item.title}</h3>
                  <p className="text-[11px] text-gray-400 mt-0.5">{item.description}</p>
                </div>
              </div>
              {item.isToggle ? (
                <div className={`w-12 h-7 rounded-full p-1 transition-all ${withdrawEnabled ? 'bg-green-500' : 'bg-gray-300'}`}>
                  <div className={`w-5 h-5 rounded-full bg-white shadow-sm transition-all ${withdrawEnabled ? 'translate-x-5' : 'translate-x-0'}`}></div>
                </div>
              ) : (
                <ChevronRight size={20} className="text-gray-300" />
              )}
            </div>
          );
        })}
      </div>

      <div className="px-4 mt-6">
        <div className="bg-gradient-to-br from-[#1E40AF] to-indigo-600 rounded-2xl p-5 text-white">
          <div className="flex items-center space-x-3 mb-3">
            <TrendingUp size={20} />
            <span className="text-xs font-bold opacity-80 uppercase tracking-wider">系统状态</span>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="text-[10px] opacity-70">提现功能</p>
              <p className="text-sm font-bold">{withdrawEnabled ? '已开启' : '已关闭'}</p>
            </div>
            <div>
              <p className="text-[10px] opacity-70">系统运行</p>
              <p className={`text-sm font-bold ${systemStatus === '正常' ? 'text-green-300' : systemStatus === '异常' ? 'text-red-300' : 'text-yellow-300'}`}>
                {statusLoading ? '检查中...' : systemStatus}
              </p>
            </div>
            {pendingWithdrawals > 0 && (
              <div className="col-span-2">
                <p className="text-[10px] opacity-70">提现提醒</p>
                <p className="text-sm font-bold text-yellow-300">
                  {withdrawalLoading ? '检查中...' : `有 ${pendingWithdrawals} 笔提现待处理`}
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Management;