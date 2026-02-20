<script>
  import { SortableTable } from '../src/index.js';
  import DataTable from './DataTable.svelte';

  // ---------------------------------------------------------------------------
  // Sample employee data (50+ entries)
  // ---------------------------------------------------------------------------
  const employees = [
    { id: 1,  name: 'Anna Schmidt',     department: 'Engineering',  role: 'Senior Dev',      salary: 85000,  startDate: '2021-03-15', active: true,  email: 'anna.schmidt@example.com' },
    { id: 2,  name: 'Ben Müller',       department: 'Marketing',    role: 'Campaign Mgr',    salary: 62000,  startDate: '2019-07-01', active: true,  email: 'ben.mueller@example.com' },
    { id: 3,  name: 'Clara Weber',      department: 'HR',           role: 'Recruiter',       salary: 54000,  startDate: '2020-11-20', active: false, email: 'clara.weber@example.com' },
    { id: 4,  name: 'David Fischer',    department: 'Engineering',  role: 'Junior Dev',      salary: 52000,  startDate: '2023-01-09', active: true,  email: 'david.fischer@example.com' },
    { id: 5,  name: 'Eva Braun',        department: 'Finance',      role: 'Controller',      salary: 71000,  startDate: '2018-05-14', active: true,  email: 'eva.braun@example.com' },
    { id: 6,  name: 'Felix Wagner',     department: 'Sales',        role: 'Account Exec',    salary: 68000,  startDate: '2022-08-30', active: true,  email: 'felix.wagner@example.com' },
    { id: 7,  name: 'Greta Becker',     department: 'Engineering',  role: 'Tech Lead',       salary: 95000,  startDate: '2017-02-28', active: true,  email: 'greta.becker@example.com' },
    { id: 8,  name: 'Hans Zimmermann',  department: 'Operations',   role: 'Ops Manager',     salary: 78000,  startDate: '2016-09-12', active: true,  email: 'hans.zimmermann@example.com' },
    { id: 9,  name: 'Iris Hoffmann',    department: 'Marketing',    role: 'Content Writer',  salary: 48000,  startDate: '2023-04-03', active: true,  email: 'iris.hoffmann@example.com' },
    { id: 10, name: 'Jan Koch',         department: 'Engineering',  role: 'DevOps',          salary: 88000,  startDate: '2020-06-17', active: false, email: 'jan.koch@example.com' },
    { id: 11, name: 'Karin Schulz',     department: 'Finance',      role: 'CFO',             salary: 140000, startDate: '2015-01-05', active: true,  email: 'karin.schulz@example.com' },
    { id: 12, name: 'Lars Richter',     department: 'Sales',        role: 'Sales Director',  salary: 110000, startDate: '2016-11-22', active: true,  email: 'lars.richter@example.com' },
    { id: 13, name: 'Mia Wolf',         department: 'HR',           role: 'HR Manager',      salary: 67000,  startDate: '2019-03-08', active: true,  email: 'mia.wolf@example.com' },
    { id: 14, name: 'Nico Schwarz',     department: 'Engineering',  role: 'Backend Dev',     salary: 80000,  startDate: '2021-09-27', active: true,  email: 'nico.schwarz@example.com' },
    { id: 15, name: 'Olivia Neumann',   department: 'Product',      role: 'Product Mgr',     salary: 92000,  startDate: '2020-01-13', active: true,  email: 'olivia.neumann@example.com' },
    { id: 16, name: 'Paul Lange',       department: 'Engineering',  role: 'Frontend Dev',    salary: 76000,  startDate: '2022-02-07', active: true,  email: 'paul.lange@example.com' },
    { id: 17, name: 'Quinn Krause',     department: 'Marketing',    role: 'SEO Specialist',  salary: 55000,  startDate: '2021-07-19', active: false, email: 'quinn.krause@example.com' },
    { id: 18, name: 'Rosa Hartmann',    department: 'Operations',   role: 'Logistics Lead',  salary: 63000,  startDate: '2019-10-04', active: true,  email: 'rosa.hartmann@example.com' },
    { id: 19, name: 'Stefan Huber',     department: 'Sales',        role: 'BDR',             salary: 46000,  startDate: '2023-06-12', active: true,  email: 'stefan.huber@example.com' },
    { id: 20, name: 'Tina Walter',      department: 'Finance',      role: 'Accountant',      salary: 59000,  startDate: '2018-12-01', active: true,  email: 'tina.walter@example.com' },
    { id: 21, name: 'Uwe Berger',       department: 'Engineering',  role: 'QA Engineer',     salary: 70000,  startDate: '2020-04-23', active: true,  email: 'uwe.berger@example.com' },
    { id: 22, name: 'Vera Meyer',       department: 'HR',           role: 'Payroll Spec',    salary: 51000,  startDate: '2021-11-30', active: true,  email: 'vera.meyer@example.com' },
    { id: 23, name: 'Wolf Schneider',   department: 'Product',      role: 'UX Designer',     salary: 82000,  startDate: '2019-05-09', active: true,  email: 'wolf.schneider@example.com' },
    { id: 24, name: 'Xena König',       department: 'Marketing',    role: 'Brand Mgr',       salary: 73000,  startDate: '2017-08-16', active: true,  email: 'xena.koenig@example.com' },
    { id: 25, name: 'Yannick Braun',    department: 'Engineering',  role: 'ML Engineer',     salary: 98000,  startDate: '2022-05-25', active: true,  email: 'yannick.braun@example.com' },
    { id: 26, name: 'Zoe Fischer',      department: 'Sales',        role: 'Key Account Mgr', salary: 84000,  startDate: '2018-03-11', active: false, email: 'zoe.fischer@example.com' },
    { id: 27, name: 'Aaron Lehmann',    department: 'Finance',      role: 'FP&A Analyst',    salary: 65000,  startDate: '2020-09-14', active: true,  email: 'aaron.lehmann@example.com' },
    { id: 28, name: 'Bianca Herrmann',  department: 'Operations',   role: 'Supply Chain',    salary: 69000,  startDate: '2019-02-28', active: true,  email: 'bianca.herrmann@example.com' },
    { id: 29, name: 'Carlo Jung',       department: 'Engineering',  role: 'Cloud Architect', salary: 112000, startDate: '2016-07-04', active: true,  email: 'carlo.jung@example.com' },
    { id: 30, name: 'Diana Fuchs',      department: 'HR',           role: 'L&D Specialist',  salary: 57000,  startDate: '2022-10-18', active: true,  email: 'diana.fuchs@example.com' },
    { id: 31, name: 'Elias Weiß',       department: 'Marketing',    role: 'Growth Hacker',   salary: 61000,  startDate: '2021-01-25', active: true,  email: 'elias.weiss@example.com' },
    { id: 32, name: 'Fiona Keller',     department: 'Product',      role: 'Data Analyst',    salary: 77000,  startDate: '2020-08-07', active: true,  email: 'fiona.keller@example.com' },
    { id: 33, name: 'Georg Bauer',      department: 'Sales',        role: 'Sales Rep',       salary: 52000,  startDate: '2023-03-01', active: true,  email: 'georg.bauer@example.com' },
    { id: 34, name: 'Hanna Klein',      department: 'Finance',      role: 'Tax Specialist',  salary: 74000,  startDate: '2018-07-22', active: false, email: 'hanna.klein@example.com' },
    { id: 35, name: 'Igor Wolff',       department: 'Engineering',  role: 'Security Eng',    salary: 91000,  startDate: '2019-12-03', active: true,  email: 'igor.wolff@example.com' },
    { id: 36, name: 'Julia Schäfer',    department: 'Operations',   role: 'Project Mgr',     salary: 83000,  startDate: '2017-04-19', active: true,  email: 'julia.schaefer@example.com' },
    { id: 37, name: 'Kai Peters',       department: 'Marketing',    role: 'Social Media Mgr',salary: 53000,  startDate: '2022-12-05', active: true,  email: 'kai.peters@example.com' },
    { id: 38, name: 'Lena Maier',       department: 'HR',           role: 'Talent Partner',  salary: 60000,  startDate: '2021-06-14', active: true,  email: 'lena.maier@example.com' },
    { id: 39, name: 'Mario Brandt',     department: 'Engineering',  role: 'Mobile Dev',      salary: 79000,  startDate: '2020-03-31', active: true,  email: 'mario.brandt@example.com' },
    { id: 40, name: 'Nina Sauer',       department: 'Product',      role: 'Scrum Master',    salary: 86000,  startDate: '2018-10-16', active: true,  email: 'nina.sauer@example.com' },
    { id: 41, name: 'Oskar Engel',      department: 'Finance',      role: 'Auditor',         salary: 72000,  startDate: '2019-08-27', active: false, email: 'oskar.engel@example.com' },
    { id: 42, name: 'Petra Vogt',       department: 'Sales',        role: 'Regional Mgr',    salary: 93000,  startDate: '2016-05-02', active: true,  email: 'petra.vogt@example.com' },
    { id: 43, name: 'Robin Stein',      department: 'Engineering',  role: 'Embedded Dev',    salary: 83000,  startDate: '2021-04-08', active: true,  email: 'robin.stein@example.com' },
    { id: 44, name: 'Sandra Horn',      department: 'Marketing',    role: 'PR Manager',      salary: 66000,  startDate: '2020-07-21', active: true,  email: 'sandra.horn@example.com' },
    { id: 45, name: 'Tom Frank',        department: 'HR',           role: 'Comp & Ben Spec', salary: 63000,  startDate: '2022-09-10', active: true,  email: 'tom.frank@example.com' },
    { id: 46, name: 'Ursula Roth',      department: 'Operations',   role: 'Facility Mgr',    salary: 58000,  startDate: '2017-12-07', active: true,  email: 'ursula.roth@example.com' },
    { id: 47, name: 'Viktor Adam',      department: 'Engineering',  role: 'Principal Dev',   salary: 118000, startDate: '2014-06-30', active: true,  email: 'viktor.adam@example.com' },
    { id: 48, name: 'Wendy Schulte',    department: 'Product',      role: 'CPO',             salary: 155000, startDate: '2013-09-23', active: true,  email: 'wendy.schulte@example.com' },
    { id: 49, name: 'Xavier Böhm',      department: 'Sales',        role: 'Sales Engineer',  salary: 88000,  startDate: '2021-02-17', active: true,  email: 'xavier.boehm@example.com' },
    { id: 50, name: 'Yvonne Krüger',    department: 'Finance',      role: 'Treasurer',       salary: 102000, startDate: '2015-11-08', active: true,  email: 'yvonne.krueger@example.com' },
    { id: 51, name: 'Zacharias Pfeiffer', department: 'Engineering', role: 'Data Engineer',  salary: 87000,  startDate: '2022-03-22', active: false, email: 'zacharias.pfeiffer@example.com' },
    { id: 52, name: 'Alma Dietrich',    department: 'Marketing',    role: 'Email Specialist', salary: 50000, startDate: '2023-07-03', active: true,  email: 'alma.dietrich@example.com' },
  ];

  // ---------------------------------------------------------------------------
  // Field definitions (plain objects — no ko-fielddefinitions dependency)
  // ---------------------------------------------------------------------------
  const fmt = new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 });
  const dateFmt = (d) => new Date(d).toLocaleDateString('de-DE');

  const fields = [
    {
      name: 'name',
      label: 'Name',
      getFieldValue: (r) => r.name,
      getFormatedFieldValue: (r) => r.name,
      getFieldValueForExport: (r) => r.name,
    },
    {
      name: 'department',
      label: 'Department',
      getFieldValue: (r) => r.department,
      getFormatedFieldValue: (r) => r.department,
      getFieldValueForExport: (r) => r.department,
    },
    {
      name: 'role',
      label: 'Role',
      getFieldValue: (r) => r.role,
      getFormatedFieldValue: (r) => r.role,
      getFieldValueForExport: (r) => r.role,
    },
    {
      name: 'salary',
      label: 'Salary',
      outputFormat: 'currency',
      getFieldValue: (r) => r.salary,
      getFormatedFieldValue: (r) => fmt.format(r.salary),
      getFieldValueForExport: (r) => r.salary.toString(),
    },
    {
      name: 'startDate',
      label: 'Start Date',
      outputFormat: 'date',
      getFieldValue: (r) => r.startDate,
      getFormatedFieldValue: (r) => dateFmt(r.startDate),
      getFieldValueForExport: (r) => r.startDate,
    },
    {
      name: 'active',
      label: 'Active',
      renderRaw: true,
      getFieldValue: (r) => r.active,
      getFormatedFieldValue: (r) =>
        r.active
          ? '<span class="badge badge-active">Yes</span>'
          : '<span class="badge badge-inactive">No</span>',
      getFieldValueForExport: (r) => (r.active ? 'Yes' : 'No'),
    },
    {
      name: 'email',
      label: 'Email',
      renderRaw: true,
      getFieldValue: (r) => r.email,
      getFormatedFieldValue: (r) => `<a href="mailto:${r.email}">${r.email}</a>`,
      getFieldValueForExport: (r) => r.email,
    },
  ];

  // ---------------------------------------------------------------------------
  // Multi-row actions
  // ---------------------------------------------------------------------------
  const multiRowActions = [
    {
      title: 'Deactivate',
      callback: async (rows) => {
        await new Promise((resolve) => setTimeout(resolve, 500));
        rows.forEach((r) => (r.active = false));
        table.setData([...employees]);
        alert(`Deactivated ${rows.length} employee(s).`);
      },
    },
    {
      title: 'Export selection',
      callback: (rows) => {
        alert(`Would export ${rows.length} row(s).`);
      },
    },
  ];

  // ---------------------------------------------------------------------------
  // Row options
  // ---------------------------------------------------------------------------
  const rowOptions = [
    {
      title: 'Edit',
      callback: (row) => alert(`Edit: ${row.name}`),
    },
    {
      title: 'Delete',
      callback: (row) => {
        const idx = employees.findIndex((e) => e.id === row.id);
        if (idx !== -1) employees.splice(idx, 1);
        table.setData([...employees]);
      },
    },
  ];

  // ---------------------------------------------------------------------------
  // SortableTable instance
  // ---------------------------------------------------------------------------
  const table = new SortableTable({
    id: 'employee-demo',
    data: employees,
    fields,
    headline: 'Employee Directory',
    sortable: true,
    searchable: true,
    exportable: true,
    pagination: true,
    rowsPerPage: 10,
    rowsPerPageSelection: [5, 10, 25, 50],
    multiRowActions,
    rowOptions,
    allowRowSelectOnCompleteRow: false,
  });
</script>

<main>
  <header class="app-header">
    <h1>@low-res/sortabletable Demo</h1>
    <p>ES6 headless table model · Svelte 5 UI · No framework dependencies</p>
  </header>

  <section class="demo-section">
    <DataTable {table} />
  </section>
</main>

<style>
  :global(body) {
    margin: 0;
    background: #f8fafc;
    font-family: system-ui, -apple-system, sans-serif;
  }

  .app-header {
    background: #1a1a2e;
    color: #fff;
    padding: 1.5rem 2rem;
    margin-bottom: 2rem;
  }

  .app-header h1 {
    margin: 0 0 0.25rem;
    font-size: 1.5rem;
  }

  .app-header p {
    margin: 0;
    opacity: 0.7;
    font-size: 0.9rem;
  }

  .demo-section {
    max-width: 1100px;
    margin: 0 auto;
    padding: 0 1.5rem 3rem;
  }

  :global(.badge) {
    display: inline-block;
    padding: 0.15rem 0.5rem;
    border-radius: 999px;
    font-size: 11px;
    font-weight: 600;
  }

  :global(.badge-active) {
    background: #d1fae5;
    color: #065f46;
  }

  :global(.badge-inactive) {
    background: #fee2e2;
    color: #991b1b;
  }

  :global(a) {
    color: #6366f1;
    text-decoration: none;
  }

  :global(a:hover) {
    text-decoration: underline;
  }
</style>
