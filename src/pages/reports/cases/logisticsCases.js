import { column, dateColumn, groupName, statusColumn } from '../reportColumns.js';
import { average, breakdown, count, equals, expandChildren, month, rate, register, total } from './reportCase.js';

const runs = { dataset: 'runs' };
const vehicles = { dataset: 'vehicles' };
const routes = { dataset: 'routes' };
const assignments = { dataset: 'assignments' };
const isActive = equals('status', 'active');
const vehicleMetrics = [count('Vehicles'), total('Fleet seats', 'capacity')];
const runCapacity = (row) => row.seatsLeft == null ? null : Number(row.seatsLeft) + Number(row.studentCount);
const runMetrics = [count('Runs'), total('Student assignments', 'studentCount'), total('Seats available', 'seatsLeft'),
  rate('Seat utilization', (row) => runCapacity(row) > 0 ? row.studentCount : null, runCapacity)];
const vehicleDriver = [column('Vehicle', 'name'), column('Plate', 'plate'), column('Driver', 'driverName'), column('Capacity', 'capacity'), statusColumn];

export const transportCases = [
  register('Scheduled run register', { ...runs, metrics: runMetrics }),
  register('Vehicle fleet register', { ...vehicles, metrics: vehicleMetrics }),
  register('Route inventory', routes),
  register('Student transport assignments', assignments),
  register('Active fleet', { ...vehicles, where: isActive, metrics: vehicleMetrics }),
  register('Inactive fleet', { ...vehicles, where: equals('status', 'inactive'), metrics: vehicleMetrics }),
  register('Vehicles without a named driver', { ...vehicles, columns: vehicleDriver, where: (row) => !row.driverName }),
  register('Vehicles without routes', { ...vehicles, where: (row) => !row.routeIds?.length }),
  register('Active route register', { ...routes, where: isActive }),
  register('Inactive route register', { ...routes, where: equals('status', 'inactive') }),
  register('Full and over-capacity runs', { ...runs, where: (row) => row.seatsLeft != null && row.seatsLeft <= 0, metrics: runMetrics }),
  register('Runs with spare seats', { ...runs, where: (row) => row.seatsLeft > 0, metrics: runMetrics }),
  register('Runs with no assigned students', { ...runs, where: (row) => row.studentCount === 0 }),
  register('Assignments without a selected stop', { ...assignments, where: (row) => !row.stopId }),
  breakdown('Fleet capacity by status', 'Vehicle status', 'status', vehicleMetrics, vehicles),
  breakdown('Route stop counts', 'Route', 'name', [count('Routes'), total('Stops', (row) => row.points?.length)], routes),
  breakdown('Run capacity and occupancy by vehicle', 'Vehicle', 'vehiclePlate', runMetrics, runs),
  breakdown('Run capacity and occupancy by route', 'Route', 'routeName', runMetrics, runs),
  breakdown('Runs by operating day', 'Day', 'days', [count('Scheduled runs'), total('Assigned places', 'studentCount')], runs),
  breakdown('Student assignments by class', 'Class', groupName, [count('Assignments')], assignments),
  breakdown('Student assignments by route and stop', 'Route and stop',
    (row) => [row.routeName, row.stop || 'No stop recorded'].filter(Boolean).join(' · '), [count('Assignments')], assignments),
];

const rooms = { dataset: 'rooms' };
const allocations = { dataset: 'allocations' };
const hostels = { dataset: 'hostels' };
const bedRows = expandChildren('beds', (row) => ({ hostelName: row.hostelName, room: row.number, block: row.block }));
const bedColumns = [
  column('Hostel', 'hostelName'), column('Block', 'block'), column('Room', 'room'), column('Bed', 'label'), statusColumn,
];
const beds = { ...rooms, expand: bedRows, columns: bedColumns };
const capacity = [count('Rooms'), total('Beds', 'bedsTotal'), total('Assigned beds', 'bedsAssigned'),
  total('Available beds', 'bedsAvailable'), rate('Occupancy', 'bedsAssigned', 'bedsTotal')];
const occupancy = [count('Allocations')];
const isActiveAllocation = (row) => row.active === true;

export const hostelCases = [
  register('Hostel inventory', hostels),
  register('Rooms and beds register', { ...rooms, metrics: capacity }),
  register('Student allocation register', allocations),
  register('Current active allocation records', { ...allocations, where: isActiveAllocation, columns: [
    column('Student', 'studentName'), column('Hostel', 'hostelName'), column('Room', 'room'), column('Bed', 'bed'), dateColumn('Assigned', 'assignedAt'), statusColumn,
  ] }),
  register('Ended or inactive allocations', { ...allocations, where: (row) => row.active === false }),
  register('Rooms with no available beds', { ...rooms, where: (row) => row.bedsTotal > 0 && row.bedsAvailable === 0, metrics: capacity }),
  register('Rooms with available beds', { ...rooms, where: (row) => row.bedsAvailable > 0, metrics: capacity }),
  register('Rooms with no bed inventory', { ...rooms, where: (row) => row.bedsTotal === 0 }),
  register('Bed inventory register', beds),
  register('Available bed register', { ...beds, where: equals('status', 'available') }),
  register('Assigned bed register', { ...beds, where: equals('status', 'assigned') }),
  register('Out of service beds', { ...beds, where: equals('status', 'outOfService') }),
  register('Beds pending rollover', { ...beds, where: equals('status', 'pendingRollover') }),
  register('Beds held by unresolved legacy records', { ...beds, where: equals('status', 'legacyHold') }),
  breakdown('Hostel occupancy and availability', 'Hostel', 'hostelName', capacity, rooms),
  breakdown('Block occupancy and availability', 'Hostel and block',
    (row) => [row.hostelName, row.block].filter(Boolean).join(' · '), capacity, rooms),
  breakdown('Occupancy by room type', 'Room type', 'roomType', capacity, rooms),
  breakdown('Beds by availability status', 'Status', 'status', [count('Beds')], beds),
  breakdown('Resident allocations by class', 'Class', groupName, occupancy, { ...allocations, where: isActiveAllocation }),
  breakdown('Allocation trends by month', 'Month', month('assignedAt'), occupancy, allocations),
  breakdown('Hostel declared capacity by category', 'Category', 'category', [count('Hostels'), total('Declared capacity', 'capacity'), average('Average capacity', 'capacity')], hostels),
];

const books = { dataset: 'books' };
const loans = { dataset: 'loans' };
const stockMetrics = [
  count('Titles'), total('Total copies', 'totalQty'),
  total('Issued', 'issuedQty'), total('Available', 'availableQty'),
];
const loanMetrics = [
  count('Loans'), total('Assessed fines', 'fine'),
  total('Collected fines', 'finePaid'), total('Pending fines', 'fineDue'),
];

export const libraryCases = [
  register('Library book catalog', { ...books, metrics: stockMetrics }),
  register('Books with available copies', { ...books, where: (row) => (row.availableQty || 0) > 0, metrics: stockMetrics }),
  register('Out-of-stock book titles', { ...books, where: (row) => (row.availableQty || 0) <= 0, metrics: stockMetrics }),
  register('Full circulation register', { ...loans, metrics: loanMetrics }),
  register('Currently issued books', { ...loans, where: equals('status', 'issued'), metrics: loanMetrics }),
  register('Overdue books register', { ...loans, where: (row) => Boolean(row.isOverdue), metrics: loanMetrics }),
  register('Loans with unpaid fines', { ...loans, where: (row) => (row.fineDue || 0) > 0, metrics: loanMetrics }),
  register('Returned & closed loans', { ...loans, where: equals('status', 'returned'), metrics: loanMetrics }),
  breakdown('Catalog stock by category', 'Category', 'category', stockMetrics, books),
  breakdown('Circulation by borrower type', 'Borrower type', 'borrowerType', loanMetrics, loans),
  breakdown('Active loans by class', 'Class', (row) => groupName(row) || 'Staff / General', loanMetrics, { ...loans, where: equals('status', 'issued') }),
  breakdown('Issue volume by month', 'Month', month('issueDate'), loanMetrics, loans),
];
