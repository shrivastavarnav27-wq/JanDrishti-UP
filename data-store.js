// Shared Data & Departmental Routing Engine for JanDrishti UP
const STORAGE_KEY = 'jandrishti_up_issues_v1';

const CATEGORY_CONFIG = {
  pothole: {
    label: 'Road Pothole',
    color: '#dc2626',
    dept: 'PWD / Nagar Nigam',
    tagClass: 'cat-pothole'
  },
  garbage: {
    label: 'Garbage Dump',
    color: '#16a34a',
    dept: 'Swachh Bharat Cell',
    tagClass: 'cat-garbage'
  },
  streetlight: {
    label: 'Broken Streetlight',
    color: '#d97706',
    dept: 'UPPCL / Streetlight Div',
    tagClass: 'cat-streetlight'
  },
  water: {
    label: 'Waterlogging',
    color: '#0284c7',
    dept: 'Jal Nigam',
    tagClass: 'cat-water'
  }
};

const DEFAULT_ISSUES = [
  {
    id: 101,
    district: 'Lucknow',
    category: 'pothole',
    title: 'Deep Crater near Shaheed Path Service Lane',
    desc: 'Heavy water-filled pothole causing two-wheeler skids during evening rush hour.',
    lat: 26.8124,
    lng: 80.9852,
    upvotes: 28,
    status: 'Hotspot Escalated',
    time: '2 hours ago',
    photo: 'https://images.unsplash.com/photo-1515162816999-a0c47dc192f7?auto=format&fit=crop&w=500&q=60'
  },
  {
    id: 102,
    district: 'Lucknow',
    category: 'garbage',
    title: 'Uncollected Waste Pile - Gomti Nagar Sector 4',
    desc: 'Garbage collection van missed 3 days; blocking pedestrian footpath.',
    lat: 26.8540,
    lng: 81.0012,
    upvotes: 19,
    status: 'Assigned to Ward Inspector',
    time: '5 hours ago',
    photo: 'https://images.unsplash.com/photo-1530587191325-3db32d826c18?auto=format&fit=crop&w=500&q=60'
  },
  {
    id: 103,
    district: 'Lucknow',
    category: 'streetlight',
    title: '6 Consecutive Streetlights Out - Alambagh Road',
    desc: 'Complete dark stretch near bus depot creating safety hazard for commuters.',
    lat: 26.8148,
    lng: 80.9015,
    upvotes: 12,
    status: 'Pending Inspection',
    time: '1 day ago',
    photo: null
  },
  {
    id: 104,
    district: 'Varanasi',
    category: 'water',
    title: 'Choked Drain Overflow - Godowlia Crossing, Varanasi',
    desc: 'Sewage backflow accumulating near main market entrance.',
    lat: 25.3109,
    lng: 83.0107,
    upvotes: 34,
    status: 'Hotspot Escalated',
    time: '3 hours ago',
    photo: null
  },
  {
    id: 105,
    district: 'Bhadohi / Gyanpur',
    category: 'pothole',
    title: 'Damaged Culvert Edge - Gyanpur Market Road',
    desc: 'Broken road shoulder slowing down school buses and ambulances.',
    lat: 25.3924,
    lng: 82.5707,
    upvotes: 16,
    status: 'Hotspot Escalated',
    time: '4 hours ago',
    photo: null
  }
];

function getIssues() {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (!saved) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(DEFAULT_ISSUES));
    return [...DEFAULT_ISSUES];
  }
  return JSON.parse(saved);
}

function saveIssues(issues) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(issues));
}

function addIssue(issueObj) {
  const issues = getIssues();
  issues.unshift(issueObj);
  saveIssues(issues);
  return issues;
}

function upvoteIssueById(id) {
  const issues = getIssues();
  const target = issues.find(item => item.id === id);
  if (target) {
    target.upvotes += 1;
    if (target.upvotes >= 15 && target.status !== 'Resolved') {
      target.status = 'Hotspot Escalated';
    }
    saveIssues(issues);
  }
  return issues;
}

function toggleResolveIssue(id) {
  const issues = getIssues();
  const target = issues.find(item => item.id === id);
  if (target) {
    if (target.status === 'Resolved') {
      target.status = target.upvotes >= 15 ? 'Hotspot Escalated' : 'Pending Inspection';
    } else {
      target.status = 'Resolved';
    }
    saveIssues(issues);
  }
  return issues;
}

function resetDemoData() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(DEFAULT_ISSUES));
  return [...DEFAULT_ISSUES];
}