import { useState } from 'react';
import { Link } from 'react-router-dom';
import useFetch from '../hooks/useFetch';
import { notificationApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { formatDateTime } from '../utils/format';
import ConfirmDialog from '../components/ConfirmDialog';
import { EmptyState, ErrorMessage, Loading, PageHeader } from '../components/StateViews';

const TYPE_LABEL = { activity: 'Activity', low_stock: 'Low stock', expiry: 'Expiry', deadline: 'Deadline', budget: 'Budget' };

export default function Notifications() {
  const { refreshUnread } = useAuth();
  const toast = useToast();
  const [onlyUnread, setOnlyUnread] = useState(false);
  const [confirm, setConfirm] = useState(null); // 'all' | 'read' | { id, title }
  const { data, loading, error, reload } = useFetch(() => notificationApi.list({ unread: onlyUnread ? 'true' : '' }), [onlyUnread]);

  const run = async (action, message) => {
    try {
      await action();
      if (message) toast.success(message);
      await reload();
      refreshUnread();
    } catch (err) { toast.error(err.message); }
  };

  const list = data?.data || [];

  return (
    <>
      <PageHeader title="Alerts" subtitle="Notifications about your household activity, stock, goals and budget.">
        <button type="button" className="btn-hp btn-hp-primary" onClick={() => run(notificationApi.markAllRead, 'All marked as read.')} disabled={!data?.unreadCount}>Mark all as read</button>
        <button type="button" className="btn-hp btn-hp-secondary" onClick={() => setConfirm('read')}>Clear read</button>
        <button type="button" className="btn-hp btn-hp-secondary" onClick={() => setConfirm('all')} disabled={list.length === 0}>Clear all</button>
      </PageHeader>

      <div className="hp-toolbar">
        <div className="btn-group" role="group" aria-label="Filter notifications">
          <button type="button" className={`btn-hp btn-hp-tab ${!onlyUnread ? 'active' : ''}`} onClick={() => setOnlyUnread(false)}>All</button>
          <button type="button" className={`btn-hp btn-hp-tab ${onlyUnread ? 'active' : ''}`} onClick={() => setOnlyUnread(true)}>Unread{data ? ` (${data.unreadCount})` : ''}</button>
        </div>
      </div>

      {error && <ErrorMessage message={error} onRetry={reload} />}
      {loading && !data && <Loading />}
      {data && (list.length === 0 ? (
        <div className="hp-panel"><EmptyState icon="bi-bell-slash" title={onlyUnread ? 'No unread notifications' : 'No notifications'} /></div>
      ) : (
        <div className="hp-notes">
          {list.map((n) => (
            <article key={n._id} className={`hp-note ${n.read ? 'is-read' : 'is-unread'}`}>
              <div className="hp-note-body">
                <div className="hp-note-meta"><span className="hp-tag">{TYPE_LABEL[n.type]}</span><small>{formatDateTime(n.createdAt)}</small></div>
                <h2>{n.title}</h2>
                <p>{n.message}</p>
                {n.link && <Link to={n.link} className="hp-link">Open related page</Link>}
              </div>
              <div className="hp-note-actions">
                <button type="button" className="btn-hp btn-hp-record btn-hp-sm" onClick={() => run(() => notificationApi.setRead(n._id, !n.read))}>
                  {n.read ? 'Mark as unread' : 'Mark as read'}
                </button>
                <button type="button" className="btn-hp btn-hp-record btn-hp-sm" onClick={() => setConfirm({ id: n._id, title: n.title })}><i className="bi bi-trash" /> Delete</button>
              </div>
            </article>
          ))}
        </div>
      ))}

      {confirm && (
        <ConfirmDialog
          title={typeof confirm === 'object' ? 'Delete notification' : confirm === 'all' ? 'Clear all notifications' : 'Clear read notifications'}
          message={typeof confirm === 'object'
            ? `Delete "${confirm.title}"? This cannot be undone.`
            : confirm === 'all'
              ? 'Delete every notification? Automatic alerts will return if their condition still applies.'
              : 'Delete all notifications you have already read?'}
          confirmLabel={typeof confirm === 'object' ? 'Delete' : 'Clear'}
          onCancel={() => setConfirm(null)}
          onConfirm={async () => {
            if (typeof confirm === 'object') {
              await notificationApi.remove(confirm.id);
              toast.success('Notification deleted.');
            } else {
              await notificationApi.clear(confirm === 'read');
              toast.success('Notifications cleared.');
            }
            setConfirm(null);
            await reload();
            refreshUnread();
          }}
        />
      )}
    </>
  );
}
