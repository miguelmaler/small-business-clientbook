import test from 'node:test';
import assert from 'node:assert/strict';

function filterClientsAndJobs(items, query) {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return items;

  return items.filter((item) => {
    const nameMatch = (item.name ?? '').toLowerCase().includes(normalized);
    const notesMatch = (item.notes ?? '').toLowerCase().includes(normalized);
    const emailMatch = (item.email ?? '').toLowerCase().includes(normalized);
    const addressMatch = (item.address ?? '').toLowerCase().includes(normalized);
    return nameMatch || notesMatch || emailMatch || addressMatch;
  });
}

test('returns all clients when search query is empty or whitespace', () => {
  const clients = [
    { id: '1', name: 'Carlos Rivera', notes: 'Custom Gate', email: 'carlos@example.com', address: 'Orem, UT' },
    { id: '2', name: 'Elena Gomez', notes: 'Fence Repair', email: 'elena@example.com', address: 'Lindon, UT' },
  ];

  assert.equal(filterClientsAndJobs(clients, '').length, 2);
  assert.equal(filterClientsAndJobs(clients, '   ').length, 2);
});

test('filters clients case-insensitively by client name or job type notes', () => {
  const clients = [
    { id: '1', name: 'Carlos Rivera', notes: 'Custom Gate', email: 'carlos@example.com', address: 'Orem, UT' },
    { id: '2', name: 'Elena Gomez', notes: 'Fence Repair', email: 'elena@example.com', address: 'Lindon, UT' },
    { id: '3', name: 'Carlos Diaz', notes: 'Welding', email: 'cdiaz@example.com', address: 'Pleasant Grove, UT' },
  ];

  assert.equal(filterClientsAndJobs(clients, 'carlos').length, 2);
  assert.equal(filterClientsAndJobs(clients, 'FENCE').length, 1);
  assert.equal(filterClientsAndJobs(clients, 'gate')[0].name, 'Carlos Rivera');
  assert.equal(filterClientsAndJobs(clients, 'nonexistent').length, 0);
});