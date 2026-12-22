import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../context/AuthContext';
import {
  getUserUsage,
  redeemCode,
  getAffCode,
  transferAffQuota,
  getAffEarnings,
  getAffPayouts,
  requestAffWithdraw,
  verifyDist2FA,
  getDistKolStatus,
  submitDistKolApply,
  Q,
} from '../api';
import { useCurrency, useSite } from '../context/SiteContext';
import CountUp from '../components/bits/CountUp';
import SecurityVerificationModal from '../components/SecurityVerificationModal';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../components/ui/select';
import toast from 'react-hot-toast';
import { Award, ChevronDown } from 'lucide-react';

const CRYPTO_NETWORKS = [
  { value: 'tron', label: 'TRON', tag: 'TRC-20' },
  { value: 'eth', label: 'Ethereum', tag: 'ERC-20' },
  { value: 'bsc', label: 'BNB Smart Chain', tag: 'BEP-20' },
  { value: 'polygon', label: 'Polygon', tag: 'PoS' },
  { value: 'solana', label: 'Solana', tag: 'SPL' },
];

const CRYPTO_TOKEN_OPTIONS = [
  { value: 'usdt', label: 'USDT' },
  { value: 'usdc', label: 'USDC' },
];

export default function Dashboard() {
  const { t } = useTranslation();
  const { user, refreshUser, updateUser } = useAuth();
  const { symbol, rate } = useCurrency();
  const { site } = useSite();
  const [usage, setUsage] = useState(null);
  const [redeemInput, setRedeemInput] = useState('');
  const [redeeming, setRedeeming] = useState(false);

  // Invitation / Aff
  const [affLink, setAffLink] = useState('');
  const [affEarnings, setAffEarnings] = useState([]);
  const [affPayouts, setAffPayouts] = useState([]);
  const [affDetailTab, setAffDetailTab] = useState('earnings');
  const [showAffEarnings, setShowAffEarnings] = useState(false);
  const [showInviteMilestones, setShowInviteMilestones] = useState(false);
  const [affEarningsLoading, setAffEarningsLoading] = useState(false);
  const [affPayoutsLoading, setAffPayoutsLoading] = useState(false);
  const [transferAmount, setTransferAmount] = useState('');
  const [transferring, setTransferring] = useState(false);
  const [showWithdrawModal, setShowWithdrawModal] = useState(false);
  const [withdrawAmount, setWithdrawAmount] = useState('');
  const [withdrawNetwork, setWithdrawNetwork] = useState(CRYPTO_NETWORKS[0].value);
  const [withdrawToken, setWithdrawToken] = useState(CRYPTO_TOKEN_OPTIONS[0].value);
  const [withdrawAddress, setWithdrawAddress] = useState('');
  const [withdrawRemark, setWithdrawRemark] = useState('');
  const [withdrawing, setWithdrawing] = useState(false);
  const [pendingWithdraw, setPendingWithdraw] = useState(null);
  const [showSecurityVerification, setShowSecurityVerification] = useState(false);
  const [securityVerificationLoading, setSecurityVerificationLoading] = useState(false);
  const [distKolStatus, setDistKolStatus] = useState(null);
  const [showKolApplyModal, setShowKolApplyModal] = useState(false);
  const [kolApplyLoading, setKolApplyLoading] = useState(false);
  const [socialLink, setSocialLink] = useState('');
  const [followers, setFollowers] = useState('');
  const [promotionPlan, setPromotionPlan] = useState('');
  const [contactInfo, setContactInfo] = useState('');

  const loadData = useCallback(async () => {
    try {
      const [usageRes, affRes, kolRes, payoutRes] = await Promise.all([
        getUserUsage(),
        getAffCode().catch(() => null),
        getDistKolStatus().catch(() => null),
        getAffPayouts({ page: 1, page_size: 20 }).catch(() => null),
      ]);
      if (usageRes.data.success) setUsage(usageRes.data.data);
      if (affRes?.data?.success && affRes.data.data) {
        setAffLink(`${window.location.origin}/register?aff=${affRes.data.data}`);
      }
      if (kolRes?.data?.success) {
        setDistKolStatus(kolRes.data.data || null);
      }
      if (payoutRes?.data?.success && Array.isArray(payoutRes.data.data)) {
        setAffPayouts(payoutRes.data.data);
      }
    } catch (e) {
      /* interceptor */
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleRedeem = async (e) => {
    e.preventDefault();
    if (!redeemInput.trim()) return;
    setRedeeming(true);
    try {
      const res = await redeemCode(redeemInput.trim());
      if (res.data.success) {
        toast.success(t('dashboard.redeemSuccess'));
        setRedeemInput('');
        await Promise.all([loadData(), refreshUser()]);
      }
    } catch (err) {
      /* interceptor */
    }
    setRedeeming(false);
  };

  const loadAffEarnings = async () => {
    setAffEarningsLoading(true);
    try {
      const res = await getAffEarnings({ page: 1, page_size: 20 });
      if (res.data.success && res.data.data) {
        setAffEarnings(res.data.data);
      }
    } catch (e) {
      /* interceptor */
    }
    setAffEarningsLoading(false);
  };

  const loadAffPayouts = async () => {
    setAffPayoutsLoading(true);
    try {
      const res = await getAffPayouts({ page: 1, page_size: 20 });
      if (res.data.success && res.data.data) {
        setAffPayouts(res.data.data);
      }
    } catch (e) {
      /* interceptor */
    }
    setAffPayoutsLoading(false);
  };

  const handleToggleAffDetails = () => {
    const nextShow = !showAffEarnings;
    setShowAffEarnings(nextShow);
    if (!nextShow) return;
    if (affDetailTab === 'payouts') {
      loadAffPayouts();
    } else {
      loadAffEarnings();
    }
  };

  const handleAffDetailTabChange = (tab) => {
    setAffDetailTab(tab);
    if (tab === 'payouts') {
      loadAffPayouts();
    } else {
      loadAffEarnings();
    }
  };

  const handleCopyAffLink = () => {
    if (!affLink) return;
    navigator.clipboard.writeText(affLink).then(() => {
      toast.success(t('topup.copied'));
    }).catch(() => {
      toast.error(t('officialChannels.copyFailed'));
    });
  };

  const getAffEarningUsername = (item) => item.username || item.display_name || (item.user_id ? `ID ${item.user_id}` : '-');

  const formatTime = (timestamp) => {
    if (!timestamp) return '-';
    return new Date(timestamp * 1000).toLocaleString();
  };

  const formatPayoutAmount = (item) => {
    const money = Number(item?.money ?? 0);
    const amount = Number(item?.amount ?? 0);
    const usdAmount = money > 0 ? money : amount;
    return `${symbol}${(usdAmount * rate).toFixed(2)}`;
  };

  const formatPayoutMethod = (method) => {
    if (!method) return '-';
    if (String(method).toLowerCase() === 'crypto') {
      return t('topup.withdrawMethodCrypto');
    }
    return method;
  };

  const getPayoutStatusMeta = (status) => {
    if (status === 0) {
      return {
        label: t('topup.withdrawStatusPending'),
        className: 'border-amber-500/20 bg-amber-500/10 text-amber-600',
      };
    }
    if (status === 1) {
      return {
        label: t('topup.withdrawStatusProcessing'),
        className: 'border-sky-500/20 bg-sky-500/10 text-sky-600',
      };
    }
    if (status === 2) {
      return {
        label: t('topup.withdrawStatusCompleted'),
        className: 'border-emerald-500/20 bg-emerald-500/10 text-emerald-600',
      };
    }
    if (status === 3) {
      return {
        label: t('topup.withdrawStatusFailed'),
        className: 'border-red-500/20 bg-red-500/10 text-red-600',
      };
    }
    return {
      label: '-',
      className: 'border-page-border bg-page-surface-hover text-page-secondary',
    };
  };

  const handleTransfer = async () => {
    const amount = Number.parseFloat(transferAmount);
    if (!Number.isFinite(amount) || amount <= 0) {
      toast.error(t('topup.enterAmount'));
      return;
    }
    const val = Math.round((amount / rate) * Q);
    if (val <= 0) {
      toast.error(t('topup.enterAmount'));
      return;
    }
    setTransferring(true);
    try {
      const res = await transferAffQuota({ quota: val });
      if (res.data.success) {
        const updated = res.data.data;
        if (updated) {
          updateUser(updated);
          setUsage((prev) => (prev ? { ...prev, quota: updated.quota } : prev));
        }
        toast.success(res.data.message || t('topup.transferSuccess'));
        setTransferAmount('');
        await Promise.all([loadData(), refreshUser()]);
      }
    } catch (e) {
      /* interceptor */
    }
    setTransferring(false);
  };

  const handleTransferAll = () => {
    if (availableAffAmount > 0) {
      setTransferAmount(availableAffAmount.toFixed(2));
    }
  };

  const resetWithdrawForm = () => {
    setWithdrawAmount('');
    setWithdrawNetwork(CRYPTO_NETWORKS[0].value);
    setWithdrawToken(CRYPTO_TOKEN_OPTIONS[0].value);
    setWithdrawAddress('');
    setWithdrawRemark('');
  };

  const handleOpenWithdraw = () => {
    resetWithdrawForm();
    setShowWithdrawModal(true);
  };

  const handleCloseWithdraw = () => {
    if (withdrawing) return;
    resetWithdrawForm();
    setShowWithdrawModal(false);
  };

  const resetKolApplyForm = () => {
    setSocialLink('');
    setFollowers('');
    setPromotionPlan('');
    setContactInfo('');
  };

  const handleOpenKolApply = () => {
    resetKolApplyForm();
    setShowKolApplyModal(true);
  };

  const handleCloseKolApply = () => {
    if (kolApplyLoading) return;
    resetKolApplyForm();
    setShowKolApplyModal(false);
  };

  const quota = usage?.quota ?? user?.quota ?? 0;
  const usedQuota = usage?.used_quota ?? user?.used_quota ?? 0;
  const packageUsedQuota = usage?.package_used_quota ?? user?.package_used_quota ?? 0;
  const requestCount = usage?.request_count ?? user?.request_count ?? 0;
  const balanceDollars = (quota / Q) * rate;
  const availableAffAmount = ((user?.aff_quota || 0) / Q) * rate;
  const defaultCommissionRate = Number(user?.default_commission_rate ?? 0.05);
  const currentCommissionRate = Number(
    user?.commission_rate ?? defaultCommissionRate,
  );
  const hasCustomCommissionRate =
    currentCommissionRate > defaultCommissionRate + 1e-8;
  let inheritedMilestoneRate = defaultCommissionRate;
  const inviteMilestoneRules = (Array.isArray(user?.invite_milestone_rules) ? user.invite_milestone_rules : [])
    .map((rule) => {
      const configuredRate = Number(rule?.commission_rate);
      if (rule?.commission_rate !== null && rule?.commission_rate !== undefined && Number.isFinite(configuredRate)) {
        inheritedMilestoneRate = configuredRate;
      }
      return {
        ...rule,
        invite_count: Number(rule?.invite_count || 0),
        reward_amount: Number(rule?.reward_amount || 0),
        effective_commission_rate: inheritedMilestoneRate,
      };
    })
    .filter((rule) => rule.invite_count > 0 && Number.isFinite(rule.reward_amount) && rule.reward_amount > 0);
  const currentInviteCount = Number(user?.aff_count || 0);
  const nextInviteMilestone = inviteMilestoneRules.find((rule) => rule.invite_count > currentInviteCount);
  const claimedInviteMilestones = inviteMilestoneRules.filter((rule) => rule.claimed).length;
  const showInviteMilestoneActivity = user?.invite_milestone_enabled && inviteMilestoneRules.length > 0;

  const formatMilestoneReward = (amount) =>
    `${amount.toLocaleString(undefined, {
      minimumFractionDigits: 0,
      maximumFractionDigits: 6,
    })}`;

  const formatMilestoneRate = (commissionRate) =>
    `${(commissionRate * 100).toLocaleString(undefined, {
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    })}%`;

  const submitWithdrawRequest = async (data) => {
    setWithdrawing(true);
    try {
      const res = await requestAffWithdraw(data, { skipErrorHandler: true });
      if (!res.data?.success) {
        throw new Error(res.data?.message || t('common.requestFailed'));
      }
      toast.success(res.data.message || t('topup.withdrawSuccess'));
      setShowWithdrawModal(false);
      resetWithdrawForm();
      await Promise.all([loadData(), refreshUser()]);
      setAffDetailTab('payouts');
      setShowAffEarnings(true);
      return true;
    } catch (error) {
      const verificationCodes = ['VERIFICATION_REQUIRED', 'VERIFICATION_EXPIRED', 'VERIFICATION_INVALID'];
      if (error.response?.status === 403 && verificationCodes.includes(error.response?.data?.code)) {
        setPendingWithdraw(data);
        setShowSecurityVerification(true);
        return false;
      }
      toast.error(error.response?.data?.message || error.message || t('common.requestFailed'));
      return false;
    } finally {
      setWithdrawing(false);
    }
  };

  const handleWithdraw = async () => {
    const amount = Number.parseFloat(withdrawAmount);
    if (!Number.isFinite(amount) || amount <= 0) {
      toast.error(t('topup.invalidWithdrawAmount'));
      return;
    }
    if (amount - availableAffAmount > 1e-8) {
      toast.error(t('topup.withdrawExceedsBalance'));
      return;
    }
    if (!withdrawNetwork || !withdrawAddress.trim()) {
      toast.error(t('topup.enterWithdrawWallet'));
      return;
    }

    await submitWithdrawRequest({
      amount: amount / rate,
      payment_method: 'crypto',
      network: withdrawNetwork,
      token: withdrawToken || CRYPTO_TOKEN_OPTIONS[0].value,
      address: withdrawAddress.trim(),
      remark: withdrawRemark.trim(),
    });
  };

  const handleSecurityVerification = async (code) => {
    if (!pendingWithdraw) return;
    setSecurityVerificationLoading(true);
    try {
      const res = await verifyDist2FA(code, { skipErrorHandler: true });
      if (!res.data?.success) {
        throw new Error(res.data?.message || t('security.verificationFailed'));
      }
      const withdrawData = pendingWithdraw;
      setPendingWithdraw(null);
      setShowSecurityVerification(false);
      await submitWithdrawRequest(withdrawData);
    } catch (error) {
      toast.error(error.response?.data?.message || error.message || t('security.verificationFailed'));
    } finally {
      setSecurityVerificationLoading(false);
    }
  };

  const closeSecurityVerification = () => {
    if (securityVerificationLoading) return;
    setPendingWithdraw(null);
    setShowSecurityVerification(false);
  };

  const openSecuritySettings = () => {
    setPendingWithdraw(null);
    setShowSecurityVerification(false);
    setShowWithdrawModal(false);
    window.location.assign('/account#security');
  };

  const handleKolApply = async () => {
    if (!socialLink.trim()) {
      toast.error(t('topup.kolSocialRequired'));
      return;
    }
    setKolApplyLoading(true);
    try {
      const res = await submitDistKolApply({
        social_link: socialLink.trim(),
        followers: followers.trim(),
        promotion_plan: promotionPlan.trim(),
        contact_info: contactInfo.trim(),
      });
      if (res.data.success) {
        toast.success(res.data.message || t('topup.kolApplySuccess'));
        setShowKolApplyModal(false);
        resetKolApplyForm();
        await Promise.all([loadData(), refreshUser()]);
      }
    } catch (err) {
      /* interceptor */
    }
    setKolApplyLoading(false);
  };

  const renderCommissionApplicationPanel = () => {
    if (hasCustomCommissionRate || distKolStatus?.status === 1) {
      return (
        <div className="glass-sm rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-sm font-medium text-page">{t('topup.kolApprovedTitle')}</p>
              <p className="mt-1 text-xs text-page-secondary">{t('topup.kolApprovedDesc')}</p>
            </div>
            <span className="rounded-full border border-emerald-500/20 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-600">
              {(currentCommissionRate * 100).toFixed(1)}%
            </span>
          </div>
          {distKolStatus?.admin_remark && (
            <p className="mt-3 text-xs text-page-muted">
              {t('topup.kolRemarkLabel')}
              {distKolStatus.admin_remark}
            </p>
          )}
        </div>
      );
    }

    if (distKolStatus?.status === 0) {
      return (
        <div className="glass-sm rounded-xl border border-amber-500/20 bg-amber-500/5 p-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-sm font-medium text-page">{t('topup.kolPendingTitle')}</p>
              <p className="mt-1 text-xs text-page-secondary">{t('topup.kolPendingDesc')}</p>
            </div>
            <span className="rounded-full border border-amber-500/20 bg-amber-500/10 px-3 py-1 text-xs font-medium text-amber-600">
              {t('topup.kolPendingBadge')}
            </span>
          </div>
        </div>
      );
    }

    return (
      <div className="glass-sm rounded-xl border border-brand-500/20 bg-brand-500/5 p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-medium text-page">{t('topup.kolApplyTitle')}</p>
            <p className="mt-1 text-xs text-page-secondary">
              {t('topup.kolApplyDesc', {
                rate: (defaultCommissionRate * 100).toFixed(1),
              })}
            </p>
          </div>
          <button
            type="button"
            onClick={handleOpenKolApply}
            className="btn-primary whitespace-nowrap px-4 py-2 text-sm"
          >
            {t('topup.kolApplyAction')}
          </button>
        </div>
        {distKolStatus?.status === 2 && (
          <p className="mt-3 text-xs text-red-500">
            {t('topup.kolRejectedLabel')}
            {distKolStatus.admin_remark || t('topup.kolRejectedFallback')}
          </p>
        )}
      </div>
    );
  };

  const latestPayout = affPayouts[0] || null;
  const openPayoutHistory = () => {
    setShowAffEarnings(true);
    handleAffDetailTabChange('payouts');
  };

  const renderLatestPayoutBanner = () => {
    if (!latestPayout || latestPayout.status === 2) {
      return null;
    }
    const statusMeta = getPayoutStatusMeta(latestPayout.status);
    const isFailed = latestPayout.status === 3;
    const isProcessing = latestPayout.status === 1;
    const containerClass = isFailed
      ? 'border-red-500/30 bg-red-500/10'
      : isProcessing
        ? 'border-sky-500/30 bg-sky-500/10'
        : 'border-amber-500/30 bg-amber-500/10';

    return (
      <div className={`mb-5 rounded-xl border p-4 ${containerClass}`}>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${statusMeta.className}`}>
                {statusMeta.label}
              </span>
              <p className="text-sm font-medium text-page">
                {isFailed
                  ? t('topup.latestWithdrawFailedTitle')
                  : isProcessing
                    ? t('topup.latestWithdrawProcessingTitle')
                    : t('topup.latestWithdrawPendingTitle')}
              </p>
            </div>
            <p className="mt-1.5 text-xs text-page-secondary">
              {formatPayoutAmount(latestPayout)} · {formatPayoutMethod(latestPayout.payment_method)} · {formatTime(latestPayout.created_time)}
            </p>
            {isFailed && (
              <p className="mt-2 rounded-lg bg-red-500/10 px-3 py-2 text-xs leading-5 text-red-600 dark:text-red-300">
                <span className="font-medium">{t('topup.withdrawRejectReason')}</span>
                {latestPayout.admin_remark || t('topup.latestWithdrawFailedFallback')}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={openPayoutHistory}
            className="btn-secondary shrink-0 self-start whitespace-nowrap px-3 py-1.5 text-xs"
          >
            {t('topup.viewWithdrawHistory')}
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="max-w-7xl mx-auto px-6 py-10">
      <div className="mb-8">
        <h1 className="text-2xl font-heading font-bold text-page mb-1">
          {t('dashboard.welcome')} {user?.display_name || user?.username || 'User'}
        </h1>
        <p className="text-sm text-page-secondary">{t('dashboard.manageDesc')}</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-6 mb-10">
        <div className="glass rounded-2xl p-6">
          <p className="text-sm text-page-secondary mb-2">{t('dashboard.balance')}</p>
          <div className="text-3xl font-bold text-page">
            {symbol}
            <CountUp from={0} to={balanceDollars} duration={1.5} decimals={2} />
          </div>
          <p className="text-xs text-page-muted mt-1">{t('dashboard.quotaUnits', { count: quota.toLocaleString() })}</p>
        </div>

        <div className="glass rounded-2xl p-6">
          <p className="text-sm text-page-secondary mb-2">{t('dashboard.used')}</p>
          <div className="text-3xl font-bold text-page">
            {symbol}
            <CountUp from={0} to={(usedQuota / Q) * rate} duration={1.5} decimals={2} />
          </div>
          <p className="text-xs text-page-muted mt-1">{t('dashboard.quotaUnits', { count: usedQuota.toLocaleString() })}</p>
        </div>

        <div className="glass rounded-2xl p-6">
          <p className="text-sm text-page-secondary mb-2">{t('dashboard.packageUsed')}</p>
          <div className="text-3xl font-bold text-page">
            {symbol}
            <CountUp from={0} to={(packageUsedQuota / Q) * rate} duration={1.5} decimals={2} />
          </div>
          <p className="text-xs text-page-muted mt-1">{t('dashboard.quotaUnits', { count: packageUsedQuota.toLocaleString() })}</p>
        </div>

        <div className="glass rounded-2xl p-6">
          <p className="text-sm text-page-secondary mb-2">{t('dashboard.totalRequests')}</p>
          <div className="text-3xl font-bold text-page">
            <CountUp from={0} to={requestCount} duration={1.5} />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="glass rounded-2xl p-6">
          <h2 className="text-lg font-semibold text-page mb-4">{t('dashboard.redeemCode')}</h2>
          <form onSubmit={handleRedeem} className="flex gap-3">
            <input
              type="text"
              value={redeemInput}
              onChange={(e) => setRedeemInput(e.target.value)}
              className="input flex-1"
              placeholder={t('dashboard.enterCode')}
            />
            <button type="submit" disabled={redeeming} className="btn-primary whitespace-nowrap">
              {redeeming ? t('dashboard.redeeming') : t('dashboard.redeem')}
            </button>
          </form>
        </div>

        <div className="glass rounded-2xl p-6">
          <h2 className="text-lg font-semibold text-page mb-4">{t('dashboard.quickLinks')}</h2>
          <div className="grid grid-cols-2 gap-3">
            <Link to="/tokens" className="glass-sm !rounded-xl px-4 py-3 hover:bg-page-surface-hover transition-colors group">
              <p className="text-sm font-medium text-page group-hover:text-page-link transition-colors">{t('dashboard.apiKeys')}</p>
              <p className="text-xs text-page-muted">{t('dashboard.manageKeys')}</p>
            </Link>
            <Link to="/topup" className="glass-sm !rounded-xl px-4 py-3 hover:bg-page-surface-hover transition-colors group">
              <p className="text-sm font-medium text-page group-hover:text-page-link transition-colors">{t('nav.topup')}</p>
              <p className="text-xs text-page-muted">{t('dashboard.topupDesc')}</p>
            </Link>
            <Link to="/packages" className="glass-sm !rounded-xl px-4 py-3 hover:bg-page-surface-hover transition-colors group">
              <p className="text-sm font-medium text-page group-hover:text-page-link transition-colors">{t('dashboard.packages')}</p>
              <p className="text-xs text-page-muted">{t('dashboard.viewPlans')}</p>
            </Link>
            <Link to="/pricing" className="glass-sm !rounded-xl px-4 py-3 hover:bg-page-surface-hover transition-colors group">
              <p className="text-sm font-medium text-page group-hover:text-page-link transition-colors">{t('dashboard.pricing')}</p>
              <p className="text-xs text-page-muted">{t('dashboard.modelPrices')}</p>
            </Link>
            <Link to="/logs" className="glass-sm !rounded-xl px-4 py-3 hover:bg-page-surface-hover transition-colors group">
              <p className="text-sm font-medium text-page group-hover:text-page-link transition-colors">{t('dashboard.logs')}</p>
              <p className="text-xs text-page-muted">{t('dashboard.viewLogs')}</p>
            </Link>
            <Link to="/account" className="glass-sm !rounded-xl px-4 py-3 hover:bg-page-surface-hover transition-colors group">
              <p className="text-sm font-medium text-page group-hover:text-page-link transition-colors">{t('dashboard.account')}</p>
              <p className="text-xs text-page-muted">{t('dashboard.accountDesc')}</p>
            </Link>
            {site?.enable_invoice && (
              <Link to="/account#invoice" className="glass-sm !rounded-xl px-4 py-3 hover:bg-page-surface-hover transition-colors group">
                <p className="text-sm font-medium text-page group-hover:text-page-link transition-colors">{t('dashboard.invoice')}</p>
                <p className="text-xs text-page-muted">{t('dashboard.invoiceDesc')}</p>
              </Link>
            )}
            {site?.allow_sub_dist && (
              <Link to="/sub-site" className="glass-sm !rounded-xl px-4 py-3 hover:bg-page-surface-hover transition-colors group">
                <p className="text-sm font-medium text-page group-hover:text-page-link transition-colors">{t('subDist.nav')}</p>
                <p className="text-xs text-page-muted">{t('subDist.dashboardEntry')}</p>
              </Link>
            )}
          </div>
        </div>
      </div>

      {affLink && (
        <div className="glass rounded-2xl p-6 mt-6">
          <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <h2 className="text-lg font-semibold text-page mb-1">{t('topup.inviteTitle')}</h2>
              <p className="text-sm text-page-secondary">{t('topup.inviteSubtitle')}</p>
            </div>
            <div className="inline-flex items-center gap-2 self-start rounded-full border border-brand-500/20 bg-brand-500/10 px-3 py-1 text-xs font-medium text-page">
              <span className="text-page-secondary">{t('topup.currentCommissionRateLabel')}</span>
              <span className="text-page-link">{(currentCommissionRate * 100).toFixed(1)}%</span>
            </div>
          </div>

          <p className="mb-5 text-xs text-page-muted">
            {t('topup.currentCommissionRateDesc', {
              rate: (defaultCommissionRate * 100).toFixed(1),
            })}
          </p>

          <div className="mb-5">
            {renderCommissionApplicationPanel()}
          </div>

          {renderLatestPayoutBanner()}

          <div className="grid grid-cols-3 gap-4 mb-6">
            <div className="glass-sm rounded-xl p-4 text-center">
              <p className="text-xs text-page-secondary mb-1">{t('topup.affAvailable')}</p>
              <p className="text-xl font-bold text-page">
                {symbol}{(((user?.aff_quota || 0) / Q) * rate).toFixed(2)}
              </p>
            </div>
            <div className="glass-sm rounded-xl p-4 text-center">
              <p className="text-xs text-page-secondary mb-1">{t('topup.affTotal')}</p>
              <p className="text-xl font-bold text-page">
                {symbol}{(((user?.aff_history_quota || 0) / Q) * rate).toFixed(2)}
              </p>
            </div>
            <div className="glass-sm rounded-xl p-4 text-center">
              <p className="text-xs text-page-secondary mb-1">{t('topup.affCount')}</p>
              <p className="text-xl font-bold text-page">{user?.aff_count || 0}</p>
            </div>
          </div>

          {showInviteMilestoneActivity && (
            <div className="mb-5 border-y border-page-border">
              <button
                type="button"
                className="flex w-full items-center gap-3 py-3 text-left"
                onClick={() => setShowInviteMilestones((visible) => !visible)}
                aria-expanded={showInviteMilestones}
              >
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-500/10 text-page-link">
                  <Award className="h-4 w-4" aria-hidden="true" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-medium text-page">{t('topup.milestoneTitle')}</span>
                  <span className="block truncate text-xs text-page-muted">
                    {nextInviteMilestone
                      ? t('topup.milestoneNext', {
                          current: currentInviteCount,
                          remaining: nextInviteMilestone.invite_count - currentInviteCount,
                        })
                      : t('topup.milestoneComplete')}
                  </span>
                </span>
                <span className="hidden shrink-0 text-xs text-page-secondary sm:block">
                  {t('topup.milestoneClaimedSummary', {
                    claimed: claimedInviteMilestones,
                    total: inviteMilestoneRules.length,
                  })}
                </span>
                <ChevronDown className={`h-4 w-4 shrink-0 text-page-muted transition-transform ${showInviteMilestones ? 'rotate-180' : ''}`} aria-hidden="true" />
              </button>

              {showInviteMilestones && (
                <div className="border-t border-page-border pb-3 pt-3">
                  <p className="mb-3 text-xs leading-5 text-page-muted">{t('topup.milestoneDescription')}</p>
                  <div className="hidden grid-cols-[1.1fr_1fr_1fr_6rem] gap-3 border-b border-page-border px-2 pb-2 text-xs text-page-muted sm:grid">
                    <span>{t('topup.milestoneInviteCount')}</span>
                    <span>{t('topup.milestoneReward')}</span>
                    <span>{t('topup.milestoneCommission')}</span>
                    <span className="text-right">{t('topup.milestoneStatus')}</span>
                  </div>
                  <div className="divide-y divide-page-border">
                    {inviteMilestoneRules.map((rule) => {
                      const isReached = currentInviteCount >= rule.invite_count;
                      const isNext = nextInviteMilestone?.invite_count === rule.invite_count;
                      const status = rule.claimed ? 'claimed' : isReached ? 'reached' : isNext ? 'progress' : 'locked';
                      const statusMeta = {
                        claimed: {
                          label: t('topup.milestoneClaimed'),
                          className: 'bg-emerald-500/10 text-page-success',
                        },
                        reached: {
                          label: t('topup.milestoneReached'),
                          className: 'bg-amber-500/10 text-page-warning',
                        },
                        progress: {
                          label: t('topup.milestoneInProgress'),
                          className: 'bg-brand-500/10 text-page-link',
                        },
                        locked: {
                          label: t('topup.milestoneLocked'),
                          className: 'bg-page-surface-hover text-page-muted',
                        },
                      }[status];

                      return (
                        <div key={rule.invite_count} className="grid grid-cols-2 gap-x-3 gap-y-2 px-2 py-3 text-sm sm:grid-cols-[1.1fr_1fr_1fr_6rem] sm:items-center">
                          <span className="font-medium text-page">
                            <span className="mr-1 text-xs text-page-muted sm:hidden">{t('topup.milestoneInviteCount')}</span>
                            {t('topup.milestonePeople', {
                              count: rule.invite_count,
                            })}
                          </span>
                          <span className="text-page-secondary">
                            <span className="mr-1 text-xs text-page-muted sm:hidden">{t('topup.milestoneReward')}</span>
                            {formatMilestoneReward(rule.reward_amount)}
                          </span>
                          <span className="text-page-secondary">
                            <span className="mr-1 text-xs text-page-muted sm:hidden">{t('topup.milestoneCommission')}</span>
                            {formatMilestoneRate(rule.effective_commission_rate)}
                          </span>
                          <span className="justify-self-start sm:justify-self-end">
                            <span className={`inline-flex rounded-full px-2 py-1 text-xs font-medium ${statusMeta.className}`}>{statusMeta.label}</span>
                          </span>
                        </div>
                      );
                    })}
                  </div>
                  <p className="mt-2 px-2 text-xs text-page-muted">{t('topup.milestonePriorityNote')}</p>
                </div>
              )}
            </div>
          )}

          <div className="mb-5">
            <label className="block text-sm font-medium text-page-label mb-2">{t('topup.inviteLink')}</label>
            <div className="flex gap-2">
              <input type="text" readOnly value={affLink} className="input flex-1 text-sm" />
              <button onClick={handleCopyAffLink} className="btn-primary whitespace-nowrap text-sm px-4">
                {t('topup.copy')}
              </button>
            </div>
          </div>

          {(user?.aff_quota || 0) > 0 && (
            <div className="mb-5">
              <div className="mb-2 flex items-center justify-between gap-3">
                <label className="block text-sm font-medium text-page-label">{t('topup.transferToBalance')}</label>
                <button type="button" onClick={handleOpenWithdraw} className="btn-secondary whitespace-nowrap px-4 py-2 text-sm">
                  {t('topup.withdraw')}
                </button>
              </div>
              <div className="flex gap-2">
                <input
                  type="number"
                  value={transferAmount}
                  onChange={(e) => setTransferAmount(e.target.value)}
                  placeholder={t('topup.transferPlaceholder')}
                  className="input flex-1 text-sm"
                  min={0}
                />
                <button
                  type="button"
                  onClick={handleTransferAll}
                  disabled={transferring || (user?.aff_quota || 0) <= 0}
                  className="btn-secondary whitespace-nowrap text-sm px-4"
                >
                  {t('topup.transferAll')}
                </button>
                <button onClick={handleTransfer} disabled={transferring} className="btn-primary whitespace-nowrap text-sm px-4">
                  {transferring ? t('topup.processing') : t('topup.transfer')}
                </button>
              </div>
            </div>
          )}

          <div>
            <div className="flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={handleToggleAffDetails}
                className="text-sm text-page-secondary hover:text-page transition-colors"
              >
                {showAffEarnings ? t('topup.hideEarnings') : t('topup.viewRewardDetails')}
              </button>
              {affPayouts.length > 0 && (!showAffEarnings || affDetailTab !== 'payouts') && (
                <button
                  type="button"
                  onClick={openPayoutHistory}
                  className="text-sm font-medium text-page-link hover:underline transition-colors"
                >
                  {t('topup.withdrawHistory')} ({affPayouts.length})
                </button>
              )}
            </div>
            {showAffEarnings && (
              <div className="mt-3">
                <div className="mb-3 flex overflow-hidden rounded-xl border border-page-border">
                  <button
                    type="button"
                    onClick={() => handleAffDetailTabChange('earnings')}
                    className={`flex-1 px-4 py-2 text-sm font-medium transition-colors ${
                      affDetailTab === 'earnings'
                        ? 'bg-page-surface-hover text-page'
                        : 'text-page-secondary hover:text-page'
                    }`}
                  >
                    {t('topup.earningDetails')}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAffDetailTabChange('payouts')}
                    className={`flex-1 border-l border-page-border px-4 py-2 text-sm font-medium transition-colors ${
                      affDetailTab === 'payouts'
                        ? 'bg-page-surface-hover text-page'
                        : 'text-page-secondary hover:text-page'
                    }`}
                  >
                    {t('topup.withdrawHistory')}
                  </button>
                </div>

                {affDetailTab === 'earnings' && affEarningsLoading ? (
                  <div className="flex justify-center py-6">
                    <div className="w-6 h-6 border-2 border-brand-500/30 border-t-brand-500 rounded-full animate-spin" />
                  </div>
                ) : affDetailTab === 'earnings' && affEarnings.length === 0 ? (
                  <p className="text-sm text-page-muted text-center py-6">{t('topup.noEarnings')}</p>
                ) : affDetailTab === 'earnings' ? (
                  <div className="space-y-2">
                    {affEarnings.map((item, i) => (
                      <div key={i} className="flex items-center justify-between glass-sm rounded-xl px-4 py-3">
                        <div className="min-w-0">
                          <p className="truncate text-sm text-page">{getAffEarningUsername(item)}</p>
                          <p className="truncate text-xs text-page-muted">
                            {item.model_name || '-'} · {formatTime(item.created_time)} · {(item.commission_rate * 100).toFixed(1)}%
                          </p>
                        </div>
                        <span className="shrink-0 text-sm font-medium text-page-success">
                          +{symbol}{((item.commission_quota / Q) * rate).toFixed(4)}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : affPayoutsLoading ? (
                  <div className="flex justify-center py-6">
                    <div className="w-6 h-6 border-2 border-brand-500/30 border-t-brand-500 rounded-full animate-spin" />
                  </div>
                ) : affPayouts.length === 0 ? (
                  <p className="text-sm text-page-muted text-center py-6">{t('topup.noWithdrawHistory')}</p>
                ) : (
                  <div className="space-y-2">
                    {affPayouts.map((item) => {
                      const statusMeta = getPayoutStatusMeta(item.status);
                      return (
                        <div key={item.id} className="glass-sm rounded-xl px-4 py-3">
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              <p className="text-sm font-medium text-page">
                                {formatPayoutAmount(item)}
                              </p>
                              <p className="mt-1 truncate text-xs text-page-muted">
                                {formatTime(item.created_time)} · {formatPayoutMethod(item.payment_method)}
                              </p>
                            </div>
                            <span className={`shrink-0 rounded-full border px-2.5 py-1 text-xs font-medium ${statusMeta.className}`}>
                              {statusMeta.label}
                            </span>
                          </div>
                          {(item.remark || item.admin_remark || item.transaction_id || item.completed_time) && (
                            <div className="mt-3 space-y-1 border-t border-page-border pt-3 text-xs text-page-muted">
                              {item.remark && (
                                <p>
                                  <span className="text-page-secondary">{t('topup.withdrawRemarkLabel')}</span>
                                  {item.remark}
                                </p>
                              )}
                              {item.admin_remark && (
                                <p className={item.status === 3 ? 'rounded-lg bg-red-500/10 px-2.5 py-1.5 text-red-600 dark:text-red-300' : ''}>
                                  <span className={item.status === 3 ? 'font-medium' : 'text-page-secondary'}>
                                    {item.status === 3 ? t('topup.withdrawRejectReason') : t('topup.withdrawAdminRemark')}
                                  </span>
                                  {item.admin_remark}
                                </p>
                              )}
                              {item.transaction_id && (
                                <p className="break-all">
                                  <span className="text-page-secondary">{t('topup.withdrawTransactionId')}</span>
                                  {item.transaction_id}
                                </p>
                              )}
                              {item.completed_time > 0 && (
                                <p>
                                  <span className="text-page-secondary">{t('topup.withdrawCompletedTime')}</span>
                                  {formatTime(item.completed_time)}
                                </p>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {showWithdrawModal && (
        <div
          className="modal-overlay fixed inset-0 z-[60] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
          onClick={handleCloseWithdraw}
        >
          <div className="glass max-h-[calc(100dvh-2rem)] w-full max-w-md overflow-y-auto rounded-2xl p-6" onClick={(e) => e.stopPropagation()}>
            <div className="mb-5">
              <h3 className="text-lg font-semibold text-page mb-1">{t('topup.withdrawTitle')}</h3>
              <p className="text-sm text-page-secondary">{t('topup.withdrawSubtitle')}</p>
            </div>

            <div className="space-y-4">
              <div>
                <label className="mb-2 block text-sm font-medium text-page-label">{t('topup.withdrawAvailable')}</label>
                <input
                  type="text"
                  readOnly
                  value={`${symbol}${availableAffAmount.toFixed(2)}`}
                  className="input bg-page-surface-hover/60 text-page-secondary"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-page-label">{t('topup.withdrawAmount')}</label>
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-page-muted">
                      {symbol}
                    </span>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={withdrawAmount}
                      onChange={(e) => setWithdrawAmount(e.target.value)}
                      placeholder="0.00"
                      className="input pl-8"
                    />
                  </div>
                  <button type="button" onClick={() => setWithdrawAmount(String(availableAffAmount))} className="btn-secondary whitespace-nowrap px-4">
                    {t('topup.withdrawAll')}
                  </button>
                </div>
              </div>

              <div className="rounded-lg border border-page-divider bg-page-surface-hover/60 p-3 text-xs text-page-secondary">
                <p className="font-medium text-page">{t('topup.withdrawCryptoWalletTitle')}</p>
                <p className="mt-1">{t('topup.withdrawCryptoOnlyNotice')}</p>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="affiliate-withdraw-network" className="mb-2 block text-sm font-medium text-page-label">{t('topup.withdrawNetwork')}</label>
                  <Select value={withdrawNetwork} onValueChange={setWithdrawNetwork}>
                    <SelectTrigger id="affiliate-withdraw-network">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {CRYPTO_NETWORKS.map((network) => (
                        <SelectItem key={network.value} value={network.value}>
                          {network.label} ({network.tag})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <label htmlFor="affiliate-withdraw-token" className="mb-2 block text-sm font-medium text-page-label">{t('topup.withdrawToken')}</label>
                  <Select value={withdrawToken} onValueChange={setWithdrawToken}>
                    <SelectTrigger id="affiliate-withdraw-token">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {CRYPTO_TOKEN_OPTIONS.map((token) => (
                        <SelectItem key={token.value} value={token.value}>
                          {token.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-page-label">{t('topup.withdrawWalletAddress')}</label>
                <input
                  type="text"
                  value={withdrawAddress}
                  onChange={(e) => setWithdrawAddress(e.target.value)}
                  placeholder={t('topup.withdrawWalletAddressPlaceholder')}
                  className="input"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-page-label">{t('topup.withdrawRemarkOptional')}</label>
                <textarea
                  value={withdrawRemark}
                  onChange={(e) => setWithdrawRemark(e.target.value)}
                  placeholder={t('topup.withdrawRemarkPlaceholder')}
                  className="input min-h-[84px] resize-y"
                />
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-3">
              <button type="button" onClick={handleCloseWithdraw} disabled={withdrawing} className="btn-secondary px-4 py-2">
                {t('tokens.cancel')}
              </button>
              <button type="button" onClick={handleWithdraw} disabled={withdrawing} className="btn-primary px-4 py-2">
                {withdrawing ? t('topup.processing') : t('topup.submitWithdraw')}
              </button>
            </div>
          </div>
        </div>
      )}

      <SecurityVerificationModal
        open={showSecurityVerification}
        loading={securityVerificationLoading}
        onClose={closeSecurityVerification}
        onVerify={handleSecurityVerification}
        onOpenSettings={openSecuritySettings}
      />

      {showKolApplyModal && (
        <div
          className="modal-overlay fixed inset-0 z-[60] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
          onClick={handleCloseKolApply}
        >
          <div className="glass max-h-[calc(100dvh-2rem)] w-full max-w-md overflow-y-auto rounded-2xl p-6" onClick={(e) => e.stopPropagation()}>
            <div className="mb-5">
              <h3 className="text-lg font-semibold text-page mb-1">{t('topup.kolApplyModalTitle')}</h3>
              <p className="text-sm text-page-secondary">{t('topup.kolApplyModalDesc')}</p>
            </div>

            <div className="space-y-4">
              <div>
                <label className="mb-2 block text-sm font-medium text-page-label">{t('topup.kolSocialLabel')}</label>
                <input
                  type="text"
                  value={socialLink}
                  onChange={(e) => setSocialLink(e.target.value)}
                  placeholder={t('topup.kolSocialPlaceholder')}
                  className="input"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-page-label">{t('topup.kolFollowersLabel')}</label>
                <input
                  type="text"
                  value={followers}
                  onChange={(e) => setFollowers(e.target.value)}
                  placeholder={t('topup.kolFollowersPlaceholder')}
                  className="input"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-page-label">{t('topup.kolPlanLabel')}</label>
                <textarea
                  value={promotionPlan}
                  onChange={(e) => setPromotionPlan(e.target.value)}
                  placeholder={t('topup.kolPlanPlaceholder')}
                  className="input min-h-[96px] resize-y"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-page-label">{t('topup.kolContactLabel')}</label>
                <input
                  type="text"
                  value={contactInfo}
                  onChange={(e) => setContactInfo(e.target.value)}
                  placeholder={t('topup.kolContactPlaceholder')}
                  className="input"
                />
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-3">
              <button type="button" onClick={handleCloseKolApply} disabled={kolApplyLoading} className="btn-secondary px-4 py-2">
                {t('tokens.cancel')}
              </button>
              <button type="button" onClick={handleKolApply} disabled={kolApplyLoading} className="btn-primary px-4 py-2">
                {kolApplyLoading ? t('topup.processing') : t('topup.kolApplySubmit')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
