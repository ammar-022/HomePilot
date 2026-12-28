import { Link } from 'react-router-dom';
import useFetch from '../hooks/useFetch';
import { recommendationApi } from '../services/api';
import { EmptyState, ErrorMessage, Loading, PageHeader } from '../components/StateViews';

const LEVEL_LABEL = { high: 'High priority', medium: 'Medium priority', low: 'Suggestion' };

export default function Recommendations() {
  const { data, loading, error, reload } = useFetch(() => recommendationApi.list().then((r) => r.data), []);

  return (
    <>
      <PageHeader title="Recommendations" subtitle="Advice generated from your real records. It updates automatically when your data changes.">
        <button type="button" className="btn-hp btn-hp-secondary" onClick={reload} disabled={loading}><i className="bi bi-arrow-clockwise" /> Refresh</button>
      </PageHeader>
      {error && <ErrorMessage message={error} onRetry={reload} />}
      {loading && !data && <Loading />}
      {data && (data.length === 0 ? (
        <div className="hp-panel"><EmptyState icon="bi-check2-circle" title="Everything looks good" text="There is nothing to recommend right now." /></div>
      ) : (
        <div className="hp-reco-list">
          {data.map((r) => (
            <article key={r.id} className={`hp-reco hp-reco-${r.level}`}>
              <div>
                <span className="hp-tag">{LEVEL_LABEL[r.level]}</span>
                <h2>{r.title}</h2>
                <p>{r.message}</p>
              </div>
              <Link to={r.link} className="btn-hp btn-hp-record btn-hp-sm">Open <i className="bi bi-arrow-right" /></Link>
            </article>
          ))}
        </div>
      ))}
    </>
  );
}
