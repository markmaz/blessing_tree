import { useEffect, useMemo, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import { commitCampaignGift, releaseCampaignGift, searchCampaignGifts } from '@/features/gifts/api/giftSearchApi';
import type { GiftSearchItem, GiftSearchResult } from '@/features/gifts/model/giftSearchTypes';
import { useCampaigns } from '@/features/campaigns/model/campaignContext';
import { canCommitGifts } from '@/features/campaigns/model/campaignPermissions';
import { getCampaignSponsorWorkspace } from '@/features/campaigns/api/campaignSponsorWorkspaceApi';
import type { CampaignSponsor } from '@/features/campaigns/model/campaignSponsorWorkspaceTypes';
import { CampaignStudioDrawer } from '@/features/campaigns/ui/CampaignStudioDrawer';
import { ConfirmationModal } from '@/shared/ui/ConfirmationModal';
import { DrawerActions } from '@/shared/ui/DrawerActions';
import { DrawerSection } from '@/shared/ui/DrawerSection';
import { TablePagination } from '@/shared/ui/TablePagination';
import { WorkspacePageHeader } from '@/shared/ui/WorkspacePageHeader';
import { WorkspaceSectionHeader } from '@/shared/ui/WorkspaceSectionHeader';
import { clampTablePage } from '@/shared/ui/tablePaginationModel';
import { filterAndSortGiftSearchItems, type GiftSearchSortKey, type GiftAvailabilityFilter } from '@/features/gifts/model/giftSearchTable';
import { ReportExportActions } from '@/features/reports/ui/ReportExportActions';
import type { ReportExportPayload } from '@/features/reports/model/reportExport';
import '@/features/campaigns/ui/campaignStudioTeam.css';
import '@/features/gifts/ui/giftWorkflow.css';

export function GiftSearchPage() {
  const { campaignId = null } = useParams();
  const { campaigns, selectedCampaignId, selectCampaign } = useCampaigns();
  const [query, setQuery] = useState('');
  const [result, setResult] = useState<GiftSearchResult | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [sponsors, setSponsors] = useState<CampaignSponsor[]>([]);
  const [selectedGift, setSelectedGift] = useState<GiftSearchItem | null>(null);
  const [detailsGift, setDetailsGift] = useState<GiftSearchItem | null>(null);
  const [pendingReleaseGift, setPendingReleaseGift] = useState<GiftSearchItem | null>(null);
  const [selectedSponsorDetailsId, setSelectedSponsorDetailsId] = useState<string | null>(null);
  const [selectedSponsorId, setSelectedSponsorId] = useState('');
  const [sponsorSearch, setSponsorSearch] = useState('');
  const [commitNotes, setCommitNotes] = useState('');
  const [isSavingGift, setIsSavingGift] = useState(false);
  const [page, setPage] = useState(1);
  const [sortKey, setSortKey] = useState<GiftSearchSortKey>('recipientId');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');
  const searchRequestId = useRef(0);
  const [availability, setAvailability] = useState<GiftAvailabilityFilter>('all');
  const [pageSize, setPageSize] = useState(25);
  const [actionMessage, setActionMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!campaignId) {
      return;
    }
    if (selectedCampaignId !== campaignId) {
      selectCampaign(campaignId);
    }
  }, [campaignId, selectCampaign, selectedCampaignId]);

  useEffect(() => {
    if (!campaignId) {
      return;
    }
    void runSearch('');
    void loadSponsors();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [campaignId]);

  const campaign = campaigns.find((item) => item.id === campaignId) ?? null;
  const canCommitCampaignGifts = canCommitGifts(campaign?.userAccess ?? null);
  const filterChips = useMemo(() => buildFilterChips(result), [result]);
  const selectedSponsor = sponsors.find((sponsor) => sponsor.id === selectedSponsorId) ?? null;
  const selectedSponsorDetails = sponsors.find((sponsor) => sponsor.id === selectedSponsorDetailsId) ?? null;
  const sortedItems = useMemo(() => filterAndSortGiftSearchItems(result?.items ?? [], availability, sortKey, sortDirection), [result?.items, availability, sortKey, sortDirection]);
  const handleSort = (key: GiftSearchSortKey) => {
    setSortDirection(key === sortKey && sortDirection === 'asc' ? 'desc' : 'asc');
    setSortKey(key);
    setPage(1);
  };
  const safePage = clampTablePage(page, sortedItems.length, pageSize);
  const pagedItems = useMemo(() => {
    return sortedItems.slice((safePage - 1) * pageSize, safePage * pageSize);
  }, [pageSize, safePage, sortedItems]);
  const giftSearchExport = useMemo(
    () => buildGiftSearchExport(campaign?.name ?? 'Campaign', result, sortedItems),
    [campaign?.name, result, sortedItems]
  );

  async function runSearch(nextQuery = query, nextAvailability = availability) {
    if (!campaignId) {
      return;
    }
    const requestId = ++searchRequestId.current;
    setIsLoading(true);
    setError(null);
    try {
      const response = await searchCampaignGifts(campaignId, nextQuery, { availability: nextAvailability });
      if (requestId !== searchRequestId.current) return;
      setResult(response);
      setPage(1);
    } catch (loadError) {
      if (requestId === searchRequestId.current) setError(loadError instanceof Error ? loadError.message : 'Unable to search gifts.');
    } finally {
      if (requestId === searchRequestId.current) setIsLoading(false);
    }
  }

  async function loadSponsors() {
    if (!campaignId) {
      return;
    }
    try {
      const workspace = await getCampaignSponsorWorkspace(campaignId);
      setSponsors(workspace.sponsors.filter((sponsor) => sponsor.participation.status !== 'CANCELLED'));
    } catch {
      setSponsors([]);
    }
  }

  function openCommitDrawer(item: GiftSearchItem) {
    setSelectedGift(item);
    setSelectedSponsorId('');
    setSponsorSearch('');
    setCommitNotes('');
    setActionMessage(null);
    setError(null);
  }

  async function handleCommitGift(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!campaignId || !selectedGift || !selectedSponsorId) {
      return;
    }
    setIsSavingGift(true);
    setError(null);
    try {
      await commitCampaignGift(campaignId, selectedGift.wishlistItemId, selectedSponsorId, commitNotes);
      setSelectedGift(null);
      setActionMessage('Gift committed.');
      await runSearch();
    } catch (commitError) {
      setError(commitError instanceof Error ? commitError.message : 'Unable to commit gift.');
    } finally {
      setIsSavingGift(false);
    }
  }

  async function handleReleaseGift(item: GiftSearchItem) {
    if (!campaignId) {
      return;
    }
    setIsSavingGift(true);
    setError(null);
    try {
      await releaseCampaignGift(campaignId, item.wishlistItemId);
      setActionMessage('Gift released.');
      await runSearch();
    } catch (releaseError) {
      setError(releaseError instanceof Error ? releaseError.message : 'Unable to release gift.');
    } finally {
      setIsSavingGift(false);
    }
  }

  function handleClearSearch() {
    setQuery('');
    void runSearch('');
  }

  function handleRemoveFilterChip(chip: GiftSearchFilterChip) {
    const nextQuery = removeFilterFromQuery(query || result?.parsedFilters.query || '', chip).trim();
    setQuery(nextQuery);
    void runSearch(nextQuery);
  }

  if (!campaignId) {
    return null;
  }

  return (
    <div className="campaign-studio-page gift-workflow-page">
      <WorkspacePageHeader
        title="Gift Search"
        description={`${campaign?.name ?? 'Campaign'} gift discovery for sponsor matching and staff operations.`}
        chips={<span className="campaign-chip campaign-chip-muted">Gift Workflow</span>}
      />

      <section className="content-card">
        <form
          className="d-flex flex-column flex-lg-row gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            void runSearch();
          }}
        >
          <label className="visually-hidden" htmlFor="gift-search-query">Search gifts</label>
          <input
            id="gift-search-query"
            className="form-control"
            placeholder="Try: coats for girls age 8, gift cards under $25, toys for teens"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
          <button
            type="button"
            className="btn btn-outline-secondary"
            disabled={isLoading || (!query && !result?.parsedFilters.query)}
            onClick={handleClearSearch}
          >
            <i className="bi bi-x-circle me-2" aria-hidden="true" />
            Clear
          </button>
          <button type="submit" className="btn btn-secondary" disabled={isLoading}>
            <i className="bi bi-search me-2" aria-hidden="true" />
            {isLoading ? 'Searching...' : 'Search'}
          </button>
        </form>

        {filterChips.length ? (
          <div className="d-flex flex-wrap align-items-center gap-2 mt-3">
            {filterChips.map((chip) => (
              <button
                key={`${chip.kind}-${chip.value ?? chip.label}`}
                type="button"
                className="badge text-bg-light border d-inline-flex align-items-center gap-1"
                onClick={() => handleRemoveFilterChip(chip)}
                aria-label={`Remove ${chip.label} filter`}
              >
                <span>{chip.label}</span>
                <i className="bi bi-x" aria-hidden="true" />
              </button>
            ))}
            <button type="button" className="btn btn-link btn-sm text-decoration-none" onClick={handleClearSearch}>
              Clear all
            </button>
          </div>
        ) : null}

        {result?.parsedFilters.warnings.length ? (
          <div className="alert alert-warning mt-3 mb-0" role="alert">
            {result.parsedFilters.warnings.join(' ')}
          </div>
        ) : null}
      </section>

      {actionMessage ? <div className="alert alert-success" role="status">{actionMessage}</div> : null}
      {error ? <div className="alert alert-danger" role="alert">{error}</div> : null}

      <section className="content-card">
        <WorkspaceSectionHeader
          title="Results"
          meta={<span className="text-muted small">{sortedItems.length} of {result?.items.length ?? 0} search results</span>}
          actions={<ReportExportActions payload={giftSearchExport} formats={['pdf', 'excel']} />}
        />
        <div className="d-flex flex-wrap align-items-end gap-3 mb-3">
          <div>
            <span className="form-label d-block">Availability</span>
            <div className="btn-group" role="group" aria-label="Gift availability">
              {(['all', 'available', 'unavailable'] as const).map((value) => (
                <button key={value} type="button" className={`btn btn-sm ${availability === value ? 'btn-secondary' : 'btn-outline-secondary'}`}
                  aria-pressed={availability === value} disabled={isLoading} onClick={() => { setAvailability(value); setPage(1); void runSearch(result?.parsedFilters.query ?? '', value); }}>
                  <i className={`bi ${value === 'all' ? 'bi-list' : value === 'available' ? 'bi-check-circle' : 'bi-dash-circle'} me-1`} aria-hidden="true" />
                  {value.charAt(0).toUpperCase() + value.slice(1)}
                </button>
              ))}
            </div>
          </div>
          <label className="form-label mb-0">Sort by
            <select className="form-select form-select-sm mt-1" value={sortKey} onChange={(event) => { setSortKey(event.target.value as GiftSearchSortKey); setPage(1); }}>
              {Object.entries(giftSortLabels).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
            </select>
          </label>
          <button type="button" className="btn btn-outline-secondary btn-sm" onClick={() => { setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc'); setPage(1); }}>
            <i className={`bi ${sortDirection === 'asc' ? 'bi-sort-up' : 'bi-sort-down'} me-1`} aria-hidden="true" />
            {sortDirection === 'asc' ? 'Ascending' : 'Descending'}
          </button>
        </div>
        {!result || sortedItems.length === 0 ? (
          <div className="campaign-studio__empty-note">No gifts match the current search and availability filter.</div>
        ) : (
          <>
            <div className="table-responsive">
              <table className="table align-middle">
                <thead>
                  <tr>
                    {([['gift', 'Gift'], ['recipientId', 'Recipient'], ['workflow', 'Workflow'], ['quantity', 'Details']] as const).map(([key, label]) => (
                      <th key={key} scope="col" aria-sort={sortKey === key ? (sortDirection === 'asc' ? 'ascending' : 'descending') : 'none'}>
                        <button type="button" className="campaign-team-table__sort" onClick={() => handleSort(key)}
                          aria-label={key === 'quantity' ? 'Sort Details by quantity remaining' : `Sort ${label}`}>
                          <span>{label}</span><i className={`bi ${sortKey === key ? (sortDirection === 'asc' ? 'bi-sort-up' : 'bi-sort-down') : 'bi-arrow-down-up'}`} aria-hidden="true" />
                        </button>
                      </th>
                    ))}
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {pagedItems.map((item) => (
                    <GiftSearchRow
                      key={item.wishlistItemId}
                      item={item}
                      isSaving={isSavingGift}
                      onOpenDetails={() => setDetailsGift(item)}
                      onOpenSponsor={item.sponsor ? () => setSelectedSponsorDetailsId(item.sponsor?.id ?? null) : undefined}
                      canCommit={canCommitCampaignGifts}
                      onCommit={() => openCommitDrawer(item)}
                      onRelease={() => setPendingReleaseGift(item)}
                    />
                  ))}
                </tbody>
              </table>
            </div>
            <TablePagination
              page={safePage}
              pageSize={pageSize}
              totalItems={sortedItems.length}
              itemLabel="gifts"
              onPageChange={setPage}
              onPageSizeChange={(nextPageSize) => {
                setPageSize(nextPageSize);
                setPage(1);
              }}
            />
          </>
        )}
      </section>

      <CampaignStudioDrawer
        isOpen={selectedGift !== null}
        title="Commit Gift"
        description={selectedGift ? selectedGift.description : undefined}
        onClose={() => setSelectedGift(null)}
        width="regular"
      >
        <form className="campaign-team-drawer__stack" onSubmit={handleCommitGift}>
          <DrawerSection
            title="Sponsor"
            description="Find and select the sponsor committing to this wishlist item."
          >
            <label className="form-label mb-0 w-100">
              Search sponsors
              <div className="input-group mt-2">
                <span className="input-group-text">
                  <i className="bi bi-search" aria-hidden="true" />
                </span>
                <input
                  className="form-control"
                  list="gift-commit-sponsor-options"
                  value={sponsorSearch}
                  onChange={(event) => {
                    const nextValue = event.target.value;
                    setSponsorSearch(nextValue);
                    const matchedSponsor = findSponsorBySearchValue(sponsors, nextValue);
                    if (matchedSponsor) {
                      setSelectedSponsorId(matchedSponsor.id);
                    }
                  }}
                  placeholder="Search name, organization, email, phone, or code"
                />
                <datalist id="gift-commit-sponsor-options">
                  {sponsors.map((sponsor) => (
                    <option key={sponsor.id} value={sponsor.displayName}>
                      {formatSponsorSummary(sponsor)}
                    </option>
                  ))}
                </datalist>
                {sponsorSearch ? (
                  <button type="button" className="btn btn-outline-secondary" onClick={() => setSponsorSearch('')}>
                    <i className="bi bi-x-lg" aria-hidden="true" />
                    <span className="visually-hidden">Clear sponsor search</span>
                  </button>
                ) : null}
              </div>
            </label>
            {selectedSponsor ? (
              <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 border rounded px-3 py-2 bg-light">
                <div>
                  <div className="small text-uppercase text-muted fw-semibold">Selected Sponsor</div>
                  <div className="fw-semibold">{selectedSponsor.displayName}</div>
                  <div className="text-muted small">{formatSponsorSummary(selectedSponsor)}</div>
                </div>
                <button
                  type="button"
                  className="btn btn-outline-secondary btn-sm"
                  onClick={() => {
                    setSelectedSponsorId('');
                    setSponsorSearch('');
                  }}
                  aria-label={`Clear selected sponsor ${selectedSponsor.displayName}`}
                >
                  <i className="bi bi-x-lg" aria-hidden="true" />
                </button>
              </div>
            ) : null}
          </DrawerSection>

          <DrawerSection title="Notes" description="Optional notes for this commitment.">
            <label className="form-label w-100">
              <textarea
                className="form-control"
                rows={3}
                value={commitNotes}
                placeholder="Add any sponsor, substitution, or delivery notes"
                onChange={(event) => setCommitNotes(event.target.value)}
              />
            </label>
          </DrawerSection>
          <DrawerActions>
            <button type="button" className="btn btn-outline-secondary" onClick={() => setSelectedGift(null)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-secondary" disabled={!selectedSponsorId || isSavingGift}>
              <i className="bi bi-check2-circle me-2" aria-hidden="true" />
              {isSavingGift ? 'Committing...' : 'Commit Gift'}
            </button>
          </DrawerActions>
        </form>
      </CampaignStudioDrawer>

      <CampaignStudioDrawer
        isOpen={detailsGift !== null}
        title={detailsGift?.recipient?.displayLabel ?? detailsGift?.recipient?.publicLabel ?? 'Gift Details'}
        description={detailsGift?.description}
        onClose={() => setDetailsGift(null)}
        width="regular"
      >
        {detailsGift ? (
          <GiftDetailsDrawerContent item={detailsGift} />
        ) : null}
      </CampaignStudioDrawer>

      <CampaignStudioDrawer
        isOpen={selectedSponsorDetailsId !== null}
        title="Sponsor Details"
        description={selectedSponsorDetails?.displayName ?? 'Sponsor'}
        onClose={() => setSelectedSponsorDetailsId(null)}
        width="regular"
      >
        {selectedSponsorDetails ? (
          <SponsorDetailsDrawerContent sponsor={selectedSponsorDetails} />
        ) : (
          <div className="campaign-studio__empty-note">Sponsor details are not available yet.</div>
        )}
      </CampaignStudioDrawer>

      <ConfirmationModal
        open={pendingReleaseGift !== null}
        title="Release Sponsor From Gift"
        message="This will remove the sponsor commitment from this gift and make the gift available again."
        detailsHeading="This will release"
        details={pendingReleaseGift ? buildReleaseDetails(pendingReleaseGift) : []}
        confirmLabel={isSavingGift ? 'Releasing...' : 'Release Sponsor'}
        tone="danger"
        isSubmitting={isSavingGift}
        onClose={() => {
          if (!isSavingGift) {
            setPendingReleaseGift(null);
          }
        }}
        onConfirm={async () => {
          if (!pendingReleaseGift) {
            return;
          }
          await handleReleaseGift(pendingReleaseGift);
          setPendingReleaseGift(null);
        }}
      />
    </div>
  );
}

interface GiftSearchFilterChip {
  kind: 'age' | 'gender' | 'category' | 'size' | 'cost';
  label: string;
  value?: string;
}

function GiftSearchRow({
  item,
  isSaving,
  onOpenDetails,
  onOpenSponsor,
  canCommit,
  onCommit,
  onRelease,
}: {
  item: GiftSearchItem;
  isSaving: boolean;
  onOpenDetails: () => void;
  onOpenSponsor?: () => void;
  canCommit: boolean;
  onCommit: () => void;
  onRelease: () => void;
}) {
  return (
    <tr>
      <td>
        <strong>{item.description}</strong>
        <div className="text-muted small">
          {item.category ?? item.itemType}{item.size ? ` · ${item.size}` : ''}
        </div>
      </td>
      <td>
        <button type="button" className="btn btn-link btn-sm p-0 text-start" onClick={onOpenDetails}>
          {item.recipient?.displayLabel ?? item.recipient?.publicLabel ?? 'Recipient'}
        </button>
        <div className="text-muted small">{formatRecipientSummary(item.recipient)}</div>
        {item.recipient?.groupLabel ? (
          <div className="text-muted small">
            <i className="bi bi-people me-1" aria-hidden="true" />
            {formatRecipientGroupLabel(item.recipient)}
          </div>
        ) : null}
      </td>
      <td>
        <span className={`badge ${item.isAvailable ? 'text-bg-success' : 'text-bg-secondary'}`}>
          {item.isAvailable ? 'Available' : item.status}
        </span>
        <div className="text-muted small">
          {item.sponsor ? (
            <>
              Sponsor:{' '}
              <button type="button" className="btn btn-link btn-sm p-0 align-baseline" onClick={onOpenSponsor}>
                {item.sponsor.displayName}
              </button>
            </>
          ) : (
            item.sponsorshipStatus
          )}
        </div>
      </td>
      <td>
        <div className="text-muted small">
          Qty {item.qtyRemaining}/{item.qtyRequested} remaining
          {item.estimatedCostCents ? ` · ${(item.estimatedCostCents / 100).toLocaleString(undefined, { style: 'currency', currency: 'USD' })}` : ''}
        </div>
        {item.labelCode ? <div className="text-muted small">Label {item.labelCode}</div> : null}
      </td>
      <td>
        {!canCommit ? (
          <span className="text-muted small">View only</span>
        ) : item.isAvailable ? (
          <button type="button" className="btn btn-outline-secondary btn-sm" onClick={onCommit} disabled={isSaving}>
            <i className="bi bi-bag-check me-1" aria-hidden="true" />
            Commit
          </button>
        ) : item.sponsorshipStatus === 'SPONSORED' ? (
          <button type="button" className="btn btn-outline-danger btn-sm" onClick={onRelease} disabled={isSaving}>
            <i className="bi bi-arrow-counterclockwise me-1" aria-hidden="true" />
            Release
          </button>
        ) : null}
      </td>
    </tr>
  );
}

function GiftDetailsDrawerContent({ item }: { item: GiftSearchItem }) {
  const recipient = item.recipient;
  return (
    <div className="campaign-team-drawer__stack">
      <DrawerSection title="Recipient" description="Recipient context for matching and gift selection.">
        <div className="row g-3">
          <DetailField label="Name" value={recipient?.displayLabel ?? recipient?.publicLabel ?? 'Recipient'} />
          <DetailField label="Recipient ID" value={recipient?.programRecipientId ?? 'Not assigned'} />
          <DetailField label="Recipient Type" value={formatEnumLabel(recipient?.recipientKind)} />
          <DetailField label="Program" value={formatEnumLabel(recipient?.programType)} />
          <DetailField label="Family/Group" value={recipient ? formatRecipientGroupLabel(recipient) : 'Not set'} />
          <DetailField label="Age" value={formatRecipientAge(recipient)} />
          <DetailField label="Gender" value={formatGender(recipient?.gender)} />
        </div>
      </DrawerSection>

      <DrawerSection title="Gift" description="Requested item details and matching notes.">
        <div className="row g-3">
          <DetailField label="Description" value={item.description} wide />
          <DetailField label="Category" value={item.category ?? 'Not set'} />
          <DetailField label="Type" value={formatEnumLabel(item.itemType)} />
          <DetailField label="Size" value={item.size ?? 'Not set'} />
          <DetailField label="Priority" value={formatEnumLabel(item.priority)} />
          <DetailField label="Estimated Cost" value={formatCurrency(item.estimatedCostCents)} />
          <DetailField label="Quantity Requested" value={String(item.qtyRequested)} />
          <DetailField label="Quantity Remaining" value={String(item.qtyRemaining)} />
          <DetailField label="Substitutions" value={item.allowSubstitute ? 'Allowed' : 'Do not substitute'} />
          <DetailField label="Label" value={item.labelCode ?? 'Not assigned'} />
          <DetailField label="Recipient Note" value={item.recipientNote ?? 'No recipient note'} wide />
          <DetailField label="Staff Notes" value={item.notes ?? 'No staff notes'} wide />
        </div>
      </DrawerSection>

      <DrawerSection title="Workflow" description="Current availability and sponsorship status.">
        <div className="row g-3">
          <DetailField label="Status" value={formatEnumLabel(item.status)} />
          <DetailField label="Availability" value={item.isAvailable ? 'Available' : 'Not available'} />
          <DetailField label="Sponsorship" value={formatEnumLabel(item.sponsorshipStatus)} />
          <DetailField label="Fulfilled Qty" value={String(item.qtyFulfilled)} />
        </div>
      </DrawerSection>
    </div>
  );
}

function SponsorDetailsDrawerContent({ sponsor }: { sponsor: CampaignSponsor }) {
  return (
    <div className="campaign-team-drawer__stack">
      <DrawerSection title="Contact" description="Sponsor identity and contact details.">
        <div className="row g-3">
          <DetailField label="Name" value={sponsor.displayName} />
          <DetailField label="Organization" value={sponsor.organizationName ?? 'Not set'} />
          <DetailField label="Email" value={sponsor.email ?? 'Not set'} />
          <DetailField label="Phone" value={sponsor.phone ?? 'Not set'} />
          <DetailField label="Preferred Contact" value={formatEnumLabel(sponsor.preferredContact)} />
          <DetailField label="Do Not Contact" value={sponsor.doNotContact ? 'Yes' : 'No'} />
          <DetailField label="Address" value={formatSponsorAddress(sponsor)} wide />
        </div>
      </DrawerSection>

      <DrawerSection title="Campaign Participation" description="Current sponsor commitment and drop-off state.">
        <div className="row g-3">
          <DetailField label="Sponsor Code" value={sponsor.participation.sponsorCode ?? 'Not assigned'} />
          <DetailField label="Status" value={formatEnumLabel(sponsor.participation.status)} />
          <DetailField label="Interest" value={formatEnumLabel(sponsor.participation.interestStatus)} />
          <DetailField label="Drop-off" value={formatEnumLabel(sponsor.participation.dropOffStatus)} />
          <DetailField label="Last Contacted" value={formatDate(sponsor.lastContactedAt)} />
          <DetailField label="Sponsored Gifts" value={String(sponsor.sponsoredItemCount)} />
          <DetailField label="Notes" value={sponsor.participation.notes ?? sponsor.notes ?? 'No notes'} wide />
        </div>
      </DrawerSection>

      <DrawerSection title="Sponsored Gifts" description="Gifts currently linked to this sponsor.">
        {sponsor.sponsoredItems.length === 0 ? (
          <div className="campaign-studio__empty-note mb-0">No gifts linked to this sponsor.</div>
        ) : (
          <div className="table-responsive">
            <table className="table table-sm align-middle mb-0">
              <thead>
                <tr>
                  <th>Recipient</th>
                  <th>Gift</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {sponsor.sponsoredItems.map((item) => (
                  <tr key={item.id}>
                    <td>
                      {item.recipient?.displayLabel ?? 'Unknown recipient'}
                      <div className="text-muted small">{item.recipient?.programRecipientId ?? 'No recipient ID'}</div>
                    </td>
                    <td>
                      {item.gift?.description ?? 'Unknown gift'}
                      <div className="text-muted small">
                        {[item.gift?.category, item.gift?.size].filter(Boolean).join(' · ') || 'No details'}
                      </div>
                    </td>
                    <td>{formatEnumLabel(item.gift?.status)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </DrawerSection>
    </div>
  );
}

function DetailField({
  label,
  value,
  wide = false,
}: {
  label: string;
  value: string;
  wide?: boolean;
}) {
  return (
    <div className={wide ? 'col-12' : 'col-md-6'}>
      <div className="small text-uppercase text-muted fw-semibold">{label}</div>
      <div>{value}</div>
    </div>
  );
}

function formatRecipientAge(recipient: GiftSearchItem['recipient']) {
  if (!recipient || recipient.age === null) {
    return 'Not set';
  }
  const unit = recipient.ageUnit === 'MONTHS' ? 'mo' : 'yr';
  return `${recipient.age} ${unit}${recipient.age === 1 ? '' : 's'}`;
}

function formatRecipientSummary(recipient: GiftSearchItem['recipient']) {
  if (!recipient) {
    return '';
  }
  return [
    recipient.programRecipientId ?? formatEnumLabel(recipient.recipientKind),
    formatRecipientAge(recipient),
    formatGender(recipient.gender),
  ].filter((value) => value && value !== 'Not set').join(' · ');
}

function formatRecipientGroupLabel(recipient: GiftSearchItem['recipient']) {
  if (!recipient) {
    return 'Not set';
  }
  return [recipient.groupProgramId, recipient.groupLabel].filter(Boolean).join(' ') || 'Not set';
}

function formatGender(value: string | null | undefined) {
  switch (value) {
    case 'F':
      return 'Female';
    case 'M':
      return 'Male';
    case 'X':
      return 'Nonbinary';
    case 'U':
      return 'Unknown';
    default:
      return 'Not set';
  }
}

function formatCurrency(value: number | null) {
  if (value === null) {
    return 'Not set';
  }
  return (value / 100).toLocaleString(undefined, { style: 'currency', currency: 'USD' });
}

function formatDate(value: string | null) {
  if (!value) {
    return 'Not set';
  }
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    return value;
  }
  return parsed.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function formatSponsorAddress(sponsor: CampaignSponsor) {
  const street = [sponsor.addressLine1, sponsor.addressLine2].filter(Boolean).join(', ');
  const cityState = [sponsor.city, sponsor.state].filter(Boolean).join(', ');
  return [street, cityState, sponsor.postalCode].filter(Boolean).join(' ') || 'Not set';
}

function formatEnumLabel(value: string | null | undefined) {
  if (!value) {
    return 'Not set';
  }
  return value
    .split('_')
    .map((segment) => `${segment.slice(0, 1)}${segment.slice(1).toLowerCase()}`)
    .join(' ');
}

function findSponsorBySearchValue(sponsors: CampaignSponsor[], value: string) {
  const normalizedValue = value.trim().toLowerCase();
  if (!normalizedValue) {
    return null;
  }
  return sponsors.find((sponsor) => sponsor.displayName.trim().toLowerCase() === normalizedValue) ?? null;
}

function formatSponsorSummary(sponsor: CampaignSponsor) {
  return [
    sponsor.organizationName,
    sponsor.email,
    sponsor.phone,
    sponsor.participation.sponsorCode ? `Code ${sponsor.participation.sponsorCode}` : null,
    `${sponsor.sponsoredItemCount} gift${sponsor.sponsoredItemCount === 1 ? '' : 's'}`,
  ].filter(Boolean).join(' · ') || 'No sponsor details';
}

function buildReleaseDetails(item: GiftSearchItem) {
  return [
    `Sponsor: ${item.sponsor?.displayName ?? 'Unknown sponsor'}`,
    `Gift: ${item.description}`,
    `Recipient: ${item.recipient?.displayLabel ?? item.recipient?.publicLabel ?? 'Recipient'}`,
    'The gift will return to available inventory for sponsor matching.',
  ];
}

function buildGiftSearchExport(
  campaignName: string,
  result: GiftSearchResult | null,
  sortedItems: GiftSearchItem[]
): ReportExportPayload {
  const searchLabel = result?.parsedFilters.query ? `Search: ${result.parsedFilters.query}` : 'All gifts';
  return {
    title: 'Gift Search Results',
    subtitle: `${campaignName} | ${searchLabel}`,
    fileName: `${campaignName}-gift-search-results`,
    sheets: [
      {
        name: 'Gift Search',
        columns: [
          { key: 'gift', label: 'Gift', pdfWidthWeight: 1.8 },
          { key: 'category', label: 'Category' },
          { key: 'size', label: 'Size', pdfWidthWeight: 0.8 },
          { key: 'recipient', label: 'Recipient', pdfWidthWeight: 1.3 },
          { key: 'recipientId', label: 'Recipient ID', pdfWidthWeight: 0.9 },
          { key: 'age', label: 'Age', pdfWidthWeight: 0.6 },
          { key: 'gender', label: 'Gender', pdfWidthWeight: 0.7 },
          { key: 'family', label: 'Family/Group', pdfWidthWeight: 1.1 },
          { key: 'status', label: 'Status', pdfWidthWeight: 0.9 },
          { key: 'sponsor', label: 'Sponsor', pdfWidthWeight: 1.3 },
          { key: 'quantity', label: 'Qty', pdfWidthWeight: 0.7 },
          { key: 'label', label: 'Label', pdfWidthWeight: 0.8 },
          { key: 'notes', label: 'Notes', pdfWidthWeight: 1.6 },
        ],
        rows: sortedItems.map((item) => ({
          gift: item.description,
          category: item.category ?? formatEnumLabel(item.itemType),
          size: item.size ?? '',
          recipient: item.recipient?.displayLabel ?? item.recipient?.publicLabel ?? '',
          recipientId: item.recipient?.programRecipientId ?? '',
          age: formatRecipientAge(item.recipient),
          gender: formatGender(item.recipient?.gender),
          family: item.recipient ? formatRecipientGroupLabel(item.recipient) : '',
          status: item.isAvailable ? 'Available' : formatEnumLabel(item.status),
          sponsor: item.sponsor?.displayName ?? '',
          quantity: `${item.qtyRemaining}/${item.qtyRequested}`,
          label: item.labelCode ?? '',
          notes: [item.recipientNote, item.notes].filter(Boolean).join(' | '),
        })),
      },
    ],
  };
}

function buildFilterChips(result: GiftSearchResult | null): GiftSearchFilterChip[] {
  if (!result) {
    return [];
  }
  const filters = result.parsedFilters;
  const chips: GiftSearchFilterChip[] = [];
  if (filters.age_min !== null || filters.age_max !== null) {
    chips.push({ kind: 'age', label: `Age ${filters.age_min ?? 'any'}-${filters.age_max ?? 'up'}` });
  }
  if (filters.gender) {
    chips.push({ kind: 'gender', label: `Gender ${filters.gender}`, value: filters.gender });
  }
  filters.categories.forEach((category) => chips.push({ kind: 'category', label: category.replace('_', ' '), value: category }));
  filters.sizes.forEach((size) => chips.push({ kind: 'size', label: `Size ${size}`, value: size }));
  if (filters.max_cost_cents !== null) {
    chips.push({
      kind: 'cost',
      label: `Under ${(filters.max_cost_cents / 100).toLocaleString(undefined, { style: 'currency', currency: 'USD' })}`,
    });
  }
  return chips;
}

function removeFilterFromQuery(query: string, chip: GiftSearchFilterChip): string {
  let nextQuery = query;

  switch (chip.kind) {
    case 'age':
      nextQuery = nextQuery
        .replace(/\b(?:ages?|between)\s+\d{1,2}\s*(?:-|to|and)\s*\d{1,2}\b/gi, ' ')
        .replace(/\b\d{1,2}\s*(?:-|to)\s*\d{1,2}\s*(?:year|yr|yo|y\/o|years old|old)?\b/gi, ' ')
        .replace(/\bage\s+\d{1,2}\b/gi, ' ')
        .replace(/\b\d{1,2}\s*(?:year|yr|yo|y\/o|years old|old)\b/gi, ' ')
        .replace(/\b(?:toddler|toddlers|teen|teens|teenager|teenagers|infant|baby|babies)\b/gi, ' ');
      break;
    case 'gender':
      nextQuery = nextQuery.replace(/\b(?:girl|girls|female|boy|boys|male|nonbinary|non-binary|gender neutral|any gender)\b/gi, ' ');
      break;
    case 'category':
      nextQuery = removeCategoryTerms(nextQuery, chip.value ?? chip.label);
      break;
    case 'size':
      if (chip.value) {
        nextQuery = nextQuery
          .replace(new RegExp(`\\bsize\\s+${escapeRegExp(chip.value)}\\b`, 'gi'), ' ')
          .replace(new RegExp(`\\b${escapeRegExp(chip.value)}\\b`, 'gi'), ' ');
      }
      break;
    case 'cost':
      nextQuery = nextQuery
        .replace(/\b(?:under|below|less than|max(?:imum)?|up to)\s+\$?\d{1,4}\b/gi, ' ')
        .replace(/\b(?:over|above|more than|min(?:imum)?|at least)\s+\$?\d{1,4}\b/gi, ' ')
        .replace(/\$?\d{1,4}\s*(?:-|to)\s*\$?\d{1,4}/gi, ' ');
      break;
  }

  return nextQuery.replace(/\s+/g, ' ').trim();
}

function removeCategoryTerms(query: string, category: string): string {
  const categoryTerms: Record<string, string[]> = {
    clothing: ['clothes', 'clothing', 'shirt', 'shirts', 'pants', 'jeans', 'jacket', 'coat', 'shoes', 'sneakers', 'boots', 'socks', 'hat', 'gloves', 'hoodie', 'sweater', 'pajamas', 'pjs', 'underwear'],
    coat: ['coat', 'coats', 'jacket', 'jackets', 'winter coat', 'warm coat', 'parka', 'hoodie', 'hoodies'],
    toy: ['toy', 'toys', 'lego', 'legos', 'blocks', 'building blocks', 'doll', 'dolls', 'barbie', 'truck', 'trucks', 'car', 'cars', 'game', 'games', 'board game', 'puzzle', 'puzzles', 'action figure', 'dinosaur', 'stuffed animal', 'plush', 'play set', 'playset', 'craft', 'crafts', 'art kit'],
    book: ['book', 'books', 'reading', 'novel', 'comic', 'journal'],
    gift_card: ['gift card', 'gift cards', 'voucher', 'vouchers'],
    essential: ['essential', 'essentials', 'hygiene', 'toiletry', 'toiletries', 'blanket', 'blankets', 'bedding', 'towel', 'diapers', 'wipes', 'soap', 'shampoo', 'toothbrush', 'toothpaste'],
    electronics: ['electronic', 'electronics', 'headphones', 'earbuds', 'tablet', 'speaker', 'bluetooth', 'charger', 'gaming', 'video game', 'controller'],
    sports: ['sport', 'sports', 'basketball', 'football', 'soccer', 'baseball', 'softball', 'volleyball', 'cleats', 'ball', 'bike', 'bicycle', 'scooter', 'skateboard'],
    art: ['art', 'arts', 'creative', 'craft', 'crafts', 'drawing', 'paint', 'painting', 'markers', 'crayons', 'colored pencils', 'sketchbook', 'art kit'],
    beauty: ['beauty', 'makeup', 'cosmetics', 'skin care', 'skincare', 'perfume', 'cologne', 'nail', 'nails', 'hair'],
  };
  return (categoryTerms[category] ?? [category.replace('_', ' ')]).reduce((currentQuery, term) => {
    return currentQuery.replace(new RegExp(`\\b${escapeRegExp(term)}\\b`, 'gi'), ' ');
  }, query);
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

const giftSortLabels: Record<GiftSearchSortKey, string> = {
  gift: 'Gift', recipientId: 'Recipient ID', recipientName: 'Recipient name',
  age: 'Age', gender: 'Gender', group: 'Group', workflow: 'Workflow',
  sponsor: 'Sponsor', quantity: 'Quantity remaining', cost: 'Estimated cost', label: 'Label',
};
