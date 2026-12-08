import { ROUTES } from '../../routes/routes.js';
import { runLabel } from '../../services/transportService.js';
import { column, countItems, dateColumn, groupName, money, reportId } from './reportColumns.js';

function transportRuns(data) {
  const vehicles = new Map(data.vehicles.map((vehicle) => [reportId(vehicle), vehicle.plate]));
  return data.runs.map((run) => ({
    ...run,
    vehiclePlate: vehicles.get(String(run.vehicleId)),
    schedule: runLabel(run),
  }));
}

function transportAssignments(data) {
  const runs = new Map(transportRuns(data).map((run) => [reportId(run), run]));
  return data.allocations.map((row) => {
    const run = runs.get(String(row.runId));
    return {
      ...row,
      routeName: run?.routeName,
      vehiclePlate: run?.vehiclePlate,
      schedule: run?.schedule,
      stop: run?.points.find((point) => point.id === row.stopId)?.label,
    };
  });
}

function hostelRooms(data) {
  const hostels = new Map(data.hostels.map((hostel) => [reportId(hostel), hostel.name]));
  return data.rooms.map((room) => ({
    ...room,
    hostelName: hostels.get(String(room.hostelId)),
    bedsTotal: room.beds.length,
    bedsAssigned: room.beds.filter((bed) => bed.status === 'assigned').length,
    bedsAvailable: room.beds.filter((bed) => bed.status === 'available').length,
  }));
}

export const transportReport = {
  title: 'Transport',
  module: 'transport',
  action: 'VIEW_TRANSPORT_WORKSPACE',
  url: '/erp/transport/workspace',
  source: ROUTES.TRANSPORT,
  datasets: [
    {
      id: 'runs', label: 'Scheduled runs', getRows: transportRuns,
      columns: [
        column('Route', 'routeName'), column('Vehicle', 'vehiclePlate'), column('Schedule', 'schedule'),
        column('Operating days', (row) => row.days?.join(', ')), column('Assigned students', 'studentCount'),
        column('Seats remaining', 'seatsLeft'), column('Status', 'status'),
      ],
    },
    {
      id: 'vehicles', label: 'Vehicles', key: 'vehicles',
      columns: [
        column('Vehicle', 'name'), column('Registration', 'plate'), column('Capacity', 'capacity'),
        column('Driver', 'driverName'), column('Routes', (row) => countItems(row.routeIds)), column('Status', 'status'),
      ],
    },
    {
      id: 'routes', label: 'Routes', key: 'routes',
      columns: [
        column('Route', 'name'), column('First stop', (row) => row.points?.[0]?.label),
        column('Last stop', (row) => row.points?.at(-1)?.label),
        column('Stops', (row) => countItems(row.points)), column('Status', 'status'),
      ],
    },
    {
      id: 'assignments', label: 'Student assignments', getRows: transportAssignments,
      columns: [
        column('Student', 'studentName'), column('Admission no.', 'admissionNumber'), column('Class', groupName),
        column('Route', 'routeName'), column('Vehicle', 'vehiclePlate'), column('Schedule', 'schedule'), column('Stop', 'stop'),
      ],
    },
  ],
};

export const hostelReport = {
  title: 'Hostel',
  module: 'hostel',
  url: '/erp/hostel/workspace',
  source: ROUTES.HOSTEL,
  datasets: [
    {
      id: 'rooms', label: 'Rooms and beds', getRows: hostelRooms,
      columns: [
        column('Hostel', 'hostelName'), column('Block', 'block'), column('Room', 'number'),
        column('Room type', 'roomType'), column('Beds', 'bedsTotal'),
        column('Assigned', 'bedsAssigned'), column('Available', 'bedsAvailable'),
      ],
    },
    {
      id: 'allocations', label: 'Student allocations', key: 'allocations',
      columns: [
        column('Student', 'studentName'), column('Class', groupName), column('Hostel', 'hostelName'),
        column('Room', 'room'), column('Bed', 'bed'), dateColumn('Assigned on', 'assignedAt'),
        column('Status', 'status'),
      ],
    },
    {
      id: 'hostels', label: 'Hostel inventory', key: 'hostels',
      columns: [
        column('Hostel', 'name'), column('Category', 'category'), column('Declared capacity', 'capacity'),
        column('Assigned wardens', (row) => countItems(row.wardens)),
      ],
    },
  ],
};

export const libraryReport = {
  title: 'Library',
  module: 'library',
  url: '/erp/library/workspace',
  source: ROUTES.LIBRARY,
  datasets: [
    {
      id: 'books', label: 'Catalog inventory', key: 'books',
      columns: [
        column('Title', 'title'), column('Author', 'author'), column('ISBN', 'isbn'),
        column('Category', 'category'), column('Rack', 'rackLocation'),
        column('Total copies', 'totalQty'), column('Issued', 'issuedQty'),
        column('Available', 'availableQty'), column('Status', 'status'),
      ],
    },
    {
      id: 'loans', label: 'Circulation & fines', key: 'issues',
      columns: [
        column('Book', 'bookTitle'), column('Borrower', 'borrowerName'),
        column('Type', 'borrowerType'), column('Class / Code', (row) => groupName(row) || row.borrowerCode),
        dateColumn('Issued', 'issueDate'), dateColumn('Due', 'dueDate'),
        dateColumn('Returned', 'returnDate'),
        column('Fine', (row) => money(row.fine)),
        column('Fine due', (row) => money(row.fineDue)),
        column('Status', 'displayStatus'),
      ],
    },
  ],
};
