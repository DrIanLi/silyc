// Public Supabase settings are loaded from businessos-config.js. Never put secret keys here.
// Never place a service-role or secret key in this file.
const BUSINESSOS_VERSION = '1.17.7';
const ACCOUNT_AGREEMENT_VERSION = '2026-12-24-v3';
const BUSINESSOS_CONFIG = window.BUSINESSOS_CONFIG || {};
const SUPABASE_URL = String(BUSINESSOS_CONFIG.supabaseUrl || 'https://YOUR-PROJECT.supabase.co').trim();
const SUPABASE_ANON_KEY = String(BUSINESSOS_CONFIG.supabasePublishableKey || 'YOUR_SUPABASE_ANON_OR_PUBLISHABLE_KEY').trim();
const BUSINESSOS_BACKUP_BUCKET = 'businessos-files';

const $ = (id) => document.getElementById(id);
const state = { supabase:null, user:null, membership:null, organization:null, businesses:[], business:null, page:'Overview', toolTab:'operations', records:[], surveys:[], memberships:[], teamMessages:[], teamMessagesError:null, teamMessagesLoading:false, editing:null, questions:[], mode:'offline' };
let signupFlow = { step:1, age:null };
let authFormSubmitting = false;
let offlineStorageWarningShown = false;
const INDUSTRIES = {
 insurance:{label:'Insurance',focus:'Policies, premiums, claims, renewals',metrics:['Policies','Claims','Renewals'],fields:[['recordTitle','Policy or claim'],['recordTypeLabel','Record type','select','Policy,Claim,Renewal'],['value','Policy / claim value','number'],['status','Status','select','New,In review,Approved,Closed'],['dueDate','Renewal / due date','date'],['notes','Notes','textarea']]},
 health:{label:'Health',focus:'Services, appointments, capacity, and operations',metrics:['Services','Bookings','Capacity'],fields:[['recordTitle','Service / operational item'],['recordTypeLabel','Record type','select','Service,Booking,Equipment,Staffing'],['value','Service price / value','number'],['status','Status','select','Planned,Available,Booked,Completed'],['dueDate','Date','date'],['notes','Operational notes (no patient details)','textarea']]},
 research:{label:'Research',focus:'Studies, grants, milestones, and publications',metrics:['Studies','Grants','Milestones'],fields:[['recordTitle','Study / research item'],['recordTypeLabel','Record type','select','Study,Grant,Milestone,Publication'],['value','Funding / value','number'],['status','Status','select','Proposed,Active,Review,Completed'],['dueDate','Target date','date'],['notes','Notes','textarea']]},
 construction:{label:'Construction',focus:'Projects, bids, materials, and milestones',metrics:['Projects','Bids','Materials'],fields:[['recordTitle','Project / site item'],['recordTypeLabel','Record type','select','Project,Bid,Material,Milestone'],['value','Contract / estimated value','number'],['status','Status','select','Quoted,Approved,In progress,On hold,Completed'],['dueDate','Target date','date'],['notes','Site / delivery notes','textarea']]},
 tech:{label:'Tech',focus:'Products, subscriptions, releases, and support',metrics:['Products','Subscriptions','Releases'],fields:[['recordTitle','Product / service item'],['recordTypeLabel','Record type','select','Product,Subscription,Release,Support'],['value','Contract / subscription value','number'],['status','Status','select','Planned,Active,Testing,Released,Retired'],['dueDate','Release / renewal date','date'],['notes','Technical notes','textarea']]},
 governmental:{label:'Governmental',focus:'Programs, budgets, service requests, and compliance',metrics:['Programs','Budgets','Requests'],fields:[['recordTitle','Program / service item'],['recordTypeLabel','Record type','select','Program,Budget,Service request,Compliance'],['value','Budget / allocation','number'],['status','Status','select','Proposed,Active,Under review,Completed'],['dueDate','Review date','date'],['notes','Public operational notes','textarea']]},
 furniture:{label:'Furniture',focus:'Product lines, inventory, orders, and production',metrics:['Product lines','Inventory items','Orders'],fields:[['recordTitle','Product / production item'],['recordTypeLabel','Record type','select','Product line,Inventory,Order,Production'],['value','Inventory / order value','number'],['status','Status','select','Designed,In production,In stock,Ordered,Delivered'],['dueDate','Expected date','date'],['notes','Materials / production notes','textarea']]},
 law:{label:'Law',focus:'Matters, billable work, retainers, and deadlines',metrics:['Matters','Billable items','Deadlines'],fields:[['recordTitle','Matter / work item'],['recordTypeLabel','Record type','select','Matter,Billable work,Retainer,Deadline'],['value','Matter / retainer value','number'],['status','Status','select','Intake,Active,Waiting,Closed'],['dueDate','Deadline','date'],['notes','Administrative notes (no confidential client details)','textarea']]},
 author:{label:'Author',focus:'Books, releases, royalties, and sales',metrics:['Books','Releases','Sales channels'],fields:[['recordTitle','Book / publishing item'],['recordTypeLabel','Record type','select','Book,Release,Royalty,Sales channel'],['value','Advance / royalty value','number'],['status','Status','select','Draft,Editing,Submitted,Published,On sale'],['dueDate','Release / payment date','date'],['notes','Publishing notes','textarea']]},
 coding:{label:'Coding',focus:'Client projects, milestones, licenses, and delivery',metrics:['Projects','Milestones','Licenses'],fields:[['recordTitle','Project / code item'],['recordTypeLabel','Record type','select','Client project,Milestone,License,Deployment'],['value','Project / license value','number'],['status','Status','select','Backlog,In progress,Testing,Delivered,Maintained'],['dueDate','Delivery date','date'],['notes','Technical / delivery notes','textarea']]},
 education:{label:'Education',focus:'Courses, enrollments, tuition, and learning operations',metrics:['Courses','Enrollments','Sessions'],fields:[['recordTitle','Course / learning item'],['recordTypeLabel','Record type','select','Course,Enrollment,Session,Program'],['value','Tuition / program value','number'],['status','Status','select','Planned,Open,In progress,Completed'],['dueDate','Start / review date','date'],['notes','Operational notes (no student sensitive data)','textarea']]},
 selling:{label:'Selling',focus:'Products, inventory, orders, and returns',metrics:['Products','Orders','Returns'],fields:[['recordTitle','Product / order item'],['recordTypeLabel','Record type','select','Product,Inventory,Order,Return'],['value','Order / inventory value','number'],['status','Status','select','Listed,In stock,Ordered,Shipped,Returned'],['dueDate','Expected date','date'],['notes','Fulfillment notes','textarea']]},
 other:{label:'Other',focus:'Custom operations and business records',metrics:['Work items','Milestones','Active records'],fields:[['recordTitle','Record name'],['recordTypeLabel','Record type','select','Work item,Milestone,Service,Other'],['value','Estimated value','number'],['status','Status','select','Planned,Active,Waiting,Completed'],['dueDate','Target date','date'],['notes','Notes','textarea']]}
};
const JOB_PROFILES = {
 organization:{label:'Organization',focus:'Departments, people, goals, projects, meetings, and organizational performance',metrics:['Departments','People','Goals'],nav:{'Industry Workspace':'Organization Hub','Customers':'People & Partners','Appointments':'Meetings'},fields:[['recordTitle','Department / initiative name'],['recordTypeLabel','Record type','select','Department,Team,Goal,Initiative,Policy,Project'],['value','Budget / target value','number'],['status','Status','select','Proposed,Active,Needs attention,Completed'],['dueDate','Review date','date'],['notes','Purpose, owner, and notes','textarea'],['owner','Responsible person'],['priority','Priority','select','Low,Medium,High'],['departmentCode','Department code'],['successMeasure','Success measure']]},
 restaurant:{label:'Restaurant',focus:'Menu, orders, reservations, ingredients, suppliers, staff shifts, and service operations',metrics:['Menu items','Orders','Reservations'],nav:{'Industry Workspace':'Restaurant Operations','Customers':'Guests','Appointments':'Reservations'},fields:[['recordTitle','Menu item / order / supply'],['recordTypeLabel','Record type','select','Menu item,Order,Ingredient,Reservation,Staff shift,Equipment,Supplier'],['value','Menu price / order value','number'],['status','Status','select','Planned,Available,In preparation,Ready,Served,Completed,Cancelled'],['dueDate','Service / delivery date','date'],['notes','Ingredients, table, allergy-process reminder, or service notes','textarea'],['quantity','Quantity / covers','number'],['supplier','Supplier'],['station','Kitchen / service station'],['shiftLead','Shift lead']]},
 finance_management:{label:'Finance / Management',focus:'Budgets, cash flow, invoices, expenses, approvals, forecasts, and performance reviews',metrics:['Budgets','Invoices','Approvals'],nav:{'Industry Workspace':'Finance & Management','Customers':'Clients & Accounts','Appointments':'Reviews & Meetings'},fields:[['recordTitle','Budget / invoice / review'],['recordTypeLabel','Record type','select','Budget,Invoice,Expense,Approval,Financial review,Purchase order'],['value','Amount (USD)','number'],['status','Status','select','Draft,Pending approval,Approved,Overdue,Paid,Closed'],['dueDate','Due / review date','date'],['notes','Reference and notes','textarea'],['reference','Invoice / purchase reference'],['owner','Budget owner / approver'],['costCenter','Cost center'],['period','Financial period']]},
 housekeeping:{label:'Housekeeping',focus:'Rooms, cleaning jobs, supply levels, schedules, assignments, and inspections',metrics:['Areas','Work orders','Inspections'],nav:{'Industry Workspace':'Housekeeping Operations','Customers':'Sites & Clients','Appointments':'Cleaning Schedule'},fields:[['recordTitle','Room / area / work order'],['recordTypeLabel','Record type','select','Room,Area,Cleaning job,Supply,Inspection,Maintenance'],['value','Estimated job / supply cost','number'],['status','Status','select','Queued,Assigned,In progress,Needs inspection,Completed,On hold'],['dueDate','Scheduled date','date'],['notes','Checklist and supply notes','textarea'],['assignedTo','Assigned staff member'],['location','Building / floor / room'],['supplyLevel','Supply level','select','In stock,Low,Out of stock,Reorder requested'],['inspectionResult','Inspection result','select','Not inspected,Pass,Rework required']]},
 style:{label:'Style',focus:'Clients, services, appointments, collections, product inventory, and campaigns',metrics:['Services','Bookings','Collections'],nav:{'Industry Workspace':'Style Studio','Customers':'Clients','Appointments':'Bookings'},fields:[['recordTitle','Service / look / collection'],['recordTypeLabel','Record type','select','Service,Look,Collection,Product,Campaign,Appointment'],['value','Service / product price','number'],['status','Status','select','Idea,Available,Booked,In progress,Ready,Completed,Cancelled'],['dueDate','Appointment / launch date','date'],['notes','Style, materials, preparation, and client preferences','textarea'],['duration','Duration / lead time'],['materials','Materials / products'],['assignedTo','Assigned stylist'],['collection','Collection / season']]},
 real_estate:{label:'Real Estate',focus:'Property listings, owners, buyers, tenants, viewings, offers, leases, and maintenance',metrics:['Properties','Viewings','Active deals'],nav:{'Industry Workspace':'Property Portfolio','Customers':'Clients & Tenants','Appointments':'Viewings & Meetings'},fields:[['recordTitle','Property address / listing name'],['recordTypeLabel','Record type','select','Listing,Property,Viewing,Offer,Lease,Maintenance,Owner,Buyer'],['value','Asking price / rent / work value (USD)','number'],['status','Status','select','Preparing,Listed,Viewing scheduled,Offer received,Under negotiation,Leased,Sold,Maintenance,Closed'],['dueDate','Viewing / closing / renewal date','date'],['notes','Property details and next steps','textarea'],['propertyType','Property type','select','House,Apartment,Condo,Commercial,Land,Other'],['bedrooms','Bedrooms','number'],['bathrooms','Bathrooms','number'],['clientName','Client / owner / tenant'],['listingCode','Listing ID'],['location','City / neighborhood']]},
 philosophy:{label:'Philosophy',focus:'Ideas, arguments, discussions, source notes, reading, and publications',metrics:['Ideas','Arguments','Discussions'],nav:{'Industry Workspace':'Ideas & Arguments','Customers':'Collaborators','Appointments':'Discussions'},fields:[['recordTitle','Idea / question / thesis'],['recordTypeLabel','Record type','select','Idea,Argument,Counterargument,Discussion,Reading note,Essay,Publication'],['value','Priority / research score','number'],['status','Status','select','Captured,Exploring,Needs evidence,Under discussion,Revising,Ready to publish,Archived'],['dueDate','Review / publication date','date'],['notes','Summary, reasoning, and next steps','textarea'],['centralClaim','Central claim'],['supportingEvidence','Supporting reasons / evidence'],['objection','Strongest objection'],['response','Response / open question'],['source','Book / author / source reference']]},
 research:{label:'Research',focus:'Research projects, questions, hypotheses, sources, methods, experiments, and findings',metrics:['Projects','Hypotheses','Findings'],nav:{'Industry Workspace':'Research Lab','Customers':'Collaborators','Appointments':'Review Sessions'},fields:[['recordTitle','Project / study / experiment'],['recordTypeLabel','Record type','select','Project,Research question,Hypothesis,Source,Experiment,Dataset,Finding,Publication'],['value','Grant / project value (USD)','number'],['status','Status','select','Proposed,Planning,In progress,Collecting data,Analyzing,Peer review,Completed,Paused'],['dueDate','Milestone / review date','date'],['notes','Method notes and next steps; avoid sensitive personal data','textarea'],['hypothesis','Hypothesis / research question'],['method','Method / protocol summary'],['source','Source / citation'],['sampleSize','Sample size / observations','number'],['result','Result / finding summary'],['reviewer','Reviewer / collaborator']]},
 media:{label:'Media',focus:'Content planning, production, assets, campaigns, publishing, and performance',metrics:['Content pieces','Campaigns','Published items'],nav:{'Industry Workspace':'Media Studio','Customers':'Audience & Partners','Appointments':'Production Schedule'},fields:[['recordTitle','Content title / production'],['recordTypeLabel','Record type','select','Video,Article,Podcast,Graphic,Campaign,Live event,Advertisement,Asset'],['value','Budget / campaign value (USD)','number'],['status','Status','select','Idea,Brief approved,In production,Editing,Review,Scheduled,Published,Paused'],['dueDate','Publish / campaign date','date'],['notes','Creative brief, links, and next steps','textarea'],['channel','Publishing channel','select','Website,YouTube,Instagram,TikTok,Podcast,Newsletter,Other'],['format','Format / length'],['owner','Producer / editor'],['campaign','Campaign name'],['assetLink','Asset location / link'],['performanceGoal','Performance goal']]},
 sales:{label:'Sales',focus:'Leads, prospects, pipeline stages, quotes, orders, follow-ups, customer relationships, and sales performance',metrics:['Leads','Open opportunities','Closed sales'],nav:{'Industry Workspace':'Sales Pipeline','Customers':'Accounts & Buyers','Appointments':'Sales Calls & Follow-ups'},fields:[['recordTitle','Lead / deal / product name'],['recordTypeLabel','Record type','select','Lead,Prospect,Opportunity,Quote,Order,Sale,Follow-up,Return'],['value','Deal / order value (USD)','number'],['status','Pipeline status','select','New lead,Contacted,Qualified,Meeting scheduled,Quote sent,Negotiation,Won,Lost,On hold'],['dueDate','Next follow-up / close date','date'],['notes','Customer needs, next action, and deal notes','textarea'],['contactName','Contact name'],['companyName','Company / account'],['productService','Product / service'],['quantity','Units / seats','number'],['source','Lead source','select','Website,Referral,Social media,Advertisement,Event,Existing customer,Other'],['probability','Win probability (%)','number'],['nextAction','Next sales action'],['owner','Sales owner']]},
 accounting:{label:"Accounting",focus:"Accounts payable and receivable, bookkeeping periods, reconciliations, invoices, and financial close",metrics:["Receivables", "Payables", "Reconciliations"],nav:{'Industry Workspace':"Accounting Desk",'Customers':"Invoices & Clients",'Appointments':"Payment Dates"},fields:[["recordTitle","Invoice / account name"],["recordTypeLabel","Record type","select","Invoice,Expense,Payment,Reconciliation,Journal entry,Tax document"],["value","Amount (USD)","number"],["status","Status","select","Draft,Awaiting payment,Partially paid,Paid,Reconciled,Overdue,Filed"],["dueDate","Due / posting date","date"],["notes","Details, owner, and next steps","textarea"],["owner","Responsible person"],["reference","Reference / ID"],["location","Location / department"]]},
 agriculture:{label:"Agriculture",focus:"Crops, fields, planting schedules, harvests, equipment, inputs, and farm operations",metrics:["Fields", "Crop cycles", "Harvests"],nav:{'Industry Workspace':"Farm Operations",'Customers':"Buyers & Suppliers",'Appointments':"Field Schedule"},fields:[["recordTitle","Field / crop / operation"],["recordTypeLabel","Record type","select","Field,Crop cycle,Planting,Harvest,Equipment,Input,Shipment"],["value","Estimated value (USD)","number"],["status","Status","select","Planned,Planted,Growing,Ready to harvest,Harvested,Stored,Shipped"],["dueDate","Planting / harvest date","date"],["notes","Details, owner, and next steps","textarea"],["owner","Responsible person"],["reference","Reference / ID"],["location","Location / department"]]},
 architecture:{label:"Architecture",focus:"Design projects, client briefs, drawings, revisions, approvals, and construction documentation",metrics:["Projects", "Design stages", "Submissions"],nav:{'Industry Workspace':"Design Studio",'Customers':"Clients & Consultants",'Appointments':"Design Reviews"},fields:[["recordTitle","Project / drawing name"],["recordTypeLabel","Record type","select","Project,Client brief,Drawing,Revision,Approval,Specification,Submission"],["value","Project fee (USD)","number"],["status","Status","select","Briefing,Concept,Design development,Client review,Approved,Submitted,Archived"],["dueDate","Review / submission date","date"],["notes","Details, owner, and next steps","textarea"],["owner","Responsible person"],["reference","Reference / ID"],["location","Location / department"]]},
 automotive:{label:"Automotive",focus:"Vehicle inventory, service jobs, parts, inspections, customer bookings, and delivery",metrics:["Vehicles", "Service jobs", "Parts orders"],nav:{'Industry Workspace':"Auto Operations",'Customers':"Drivers & Customers",'Appointments':"Service Bookings"},fields:[["recordTitle","Vehicle / service item"],["recordTypeLabel","Record type","select","Vehicle,Service job,Inspection,Part,Parts order,Trade-in,Delivery"],["value","Sale / service value (USD)","number"],["status","Status","select","Booked,Checked in,Diagnosing,Awaiting parts,In service,Ready,Delivered"],["dueDate","Booking / delivery date","date"],["notes","Details, owner, and next steps","textarea"],["owner","Responsible person"],["reference","Reference / ID"],["location","Location / department"]]},
 beauty:{label:"Beauty & Personal Care",focus:"Client bookings, service menus, product stock, staff schedules, packages, and repeat visits",metrics:["Services", "Bookings", "Product stock"],nav:{'Industry Workspace':"Beauty Studio",'Customers':"Clients",'Appointments':"Appointments"},fields:[["recordTitle","Service / client booking"],["recordTypeLabel","Record type","select","Service,Booking,Product,Package,Staff shift,Promotion,Consultation"],["value","Service / product price (USD)","number"],["status","Status","select","Requested,Booked,Confirmed,In progress,Ready,Completed,Cancelled"],["dueDate","Appointment date","date"],["notes","Details, owner, and next steps","textarea"],["owner","Responsible person"],["reference","Reference / ID"],["location","Location / department"]]},
 consulting:{label:"Consulting",focus:"Client engagements, proposals, deliverables, milestones, billable work, and renewals",metrics:["Engagements", "Deliverables", "Proposals"],nav:{'Industry Workspace':"Consulting Projects",'Customers':"Clients & Partners",'Appointments':"Client Meetings"},fields:[["recordTitle","Engagement / deliverable"],["recordTypeLabel","Record type","select","Engagement,Proposal,Deliverable,Milestone,Workshop,Invoice,Renewal"],["value","Fee / contract value (USD)","number"],["status","Status","select","Lead,Proposal,Approved,In progress,Client review,Delivered,Closed"],["dueDate","Milestone / due date","date"],["notes","Details, owner, and next steps","textarea"],["owner","Responsible person"],["reference","Reference / ID"],["location","Location / department"]]},
 customer_support:{label:"Customer Support",focus:"Support tickets, queues, service levels, escalations, knowledge articles, and customer feedback",metrics:["Open tickets", "Escalations", "Resolved cases"],nav:{'Industry Workspace':"Support Center",'Customers':"Customers",'Appointments':"Follow-ups"},fields:[["recordTitle","Ticket / issue title"],["recordTypeLabel","Record type","select","Ticket,Escalation,Knowledge article,Feedback,Service issue,Refund,Follow-up"],["value","Refund / service value (USD)","number"],["status","Status","select","New,Assigned,In progress,Waiting for customer,Escalated,Resolved,Closed"],["dueDate","Response / resolution date","date"],["notes","Details, owner, and next steps","textarea"],["owner","Responsible person"],["reference","Reference / ID"],["location","Location / department"]]},
 design:{label:"Design",focus:"Creative briefs, design projects, assets, review rounds, approvals, and delivery versions",metrics:["Projects", "Assets", "Reviews"],nav:{'Industry Workspace':"Creative Studio",'Customers':"Clients & Collaborators",'Appointments':"Design Reviews"},fields:[["recordTitle","Design / asset name"],["recordTypeLabel","Record type","select","Brief,Project,Asset,Prototype,Revision,Approval,Delivery"],["value","Project / asset value (USD)","number"],["status","Status","select","Briefed,Concept,In design,Internal review,Client review,Approved,Delivered"],["dueDate","Review / delivery date","date"],["notes","Details, owner, and next steps","textarea"],["owner","Responsible person"],["reference","Reference / ID"],["location","Location / department"]]},
 events:{label:"Events",focus:"Event planning, venues, vendors, run-of-show schedules, registrations, budgets, and follow-ups",metrics:["Events", "Registrations", "Vendor tasks"],nav:{'Industry Workspace':"Event Planner",'Customers':"Guests & Vendors",'Appointments':"Event Calendar"},fields:[["recordTitle","Event / planning item"],["recordTypeLabel","Record type","select","Event,Venue,Vendor,Registration,Schedule item,Equipment,Task"],["value","Budget / ticket value (USD)","number"],["status","Status","select","Planning,Venue confirmed,Registration open,Ready,Live,Completed,Cancelled"],["dueDate","Event / setup date","date"],["notes","Details, owner, and next steps","textarea"],["owner","Responsible person"],["reference","Reference / ID"],["location","Location / department"]]},
 hospitality:{label:"Hospitality",focus:"Guest stays, rooms, reservations, housekeeping coordination, facilities, and guest requests",metrics:["Rooms", "Reservations", "Guest requests"],nav:{'Industry Workspace':"Guest Operations",'Customers':"Guests & Partners",'Appointments':"Check-ins & Bookings"},fields:[["recordTitle","Room / guest service item"],["recordTypeLabel","Record type","select","Room,Reservation,Guest request,Facility,Service,Group booking,Shift"],["value","Booking / service value (USD)","number"],["status","Status","select","Available,Reserved,Arriving,Checked in,In service,Checked out,Needs attention"],["dueDate","Arrival / service date","date"],["notes","Details, owner, and next steps","textarea"],["owner","Responsible person"],["reference","Reference / ID"],["location","Location / department"]]},
 human_resources:{label:"Human Resources",focus:"Recruitment, onboarding, staff records, training, leave requests, and performance cycles",metrics:["Open roles", "Onboarding", "Training"],nav:{'Industry Workspace':"People Operations",'Customers':"Candidates & Staff",'Appointments':"Interviews & Reviews"},fields:[["recordTitle","Role / people-process item"],["recordTypeLabel","Record type","select","Job opening,Candidate,Onboarding,Training,Leave request,Review,Policy"],["value","Salary range / budget (USD)","number"],["status","Status","select","Draft,Open,Screening,Interview,Offer,Active,Completed,Archived"],["dueDate","Interview / review date","date"],["notes","Details, owner, and next steps","textarea"],["owner","Responsible person"],["reference","Reference / ID"],["location","Location / department"]]},
 logistics:{label:"Logistics",focus:"Shipments, routes, warehouse movements, carrier bookings, delivery exceptions, and inventory flow",metrics:["Shipments", "Deliveries", "Exceptions"],nav:{'Industry Workspace':"Logistics Control",'Customers':"Customers & Carriers",'Appointments':"Dispatch Schedule"},fields:[["recordTitle","Shipment / route reference"],["recordTypeLabel","Record type","select","Shipment,Route,Delivery,Warehouse move,Carrier booking,Exception,Inventory transfer"],["value","Shipment value (USD)","number"],["status","Status","select","Created,Booked,Picked up,In transit,Delayed,Delivered,Exception closed"],["dueDate","Pickup / delivery date","date"],["notes","Details, owner, and next steps","textarea"],["owner","Responsible person"],["reference","Reference / ID"],["location","Location / department"]]},
 manufacturing:{label:"Manufacturing",focus:"Production orders, work centers, materials, quality checks, maintenance, and dispatch",metrics:["Work orders", "Materials", "Quality checks"],nav:{'Industry Workspace':"Production Floor",'Customers':"Suppliers & Buyers",'Appointments':"Production Schedule"},fields:[["recordTitle","Production / work order"],["recordTypeLabel","Record type","select","Production order,Material,Work center,Quality check,Maintenance,Finished goods,Dispatch"],["value","Batch / order value (USD)","number"],["status","Status","select","Planned,Released,In production,Quality check,Rework,Ready,Dispatched"],["dueDate","Production / dispatch date","date"],["notes","Details, owner, and next steps","textarea"],["owner","Responsible person"],["reference","Reference / ID"],["location","Location / department"]]},
 marketing:{label:"Marketing",focus:"Campaigns, audiences, content, channels, budgets, launch calendars, and performance results",metrics:["Campaigns", "Content items", "Channel results"],nav:{'Industry Workspace':"Marketing Hub",'Customers':"Audiences & Partners",'Appointments':"Campaign Calendar"},fields:[["recordTitle","Campaign / content title"],["recordTypeLabel","Record type","select","Campaign,Content,Audience,Channel,Promotion,Partnership,Report"],["value","Campaign budget (USD)","number"],["status","Status","select","Idea,Brief,Planned,In progress,In review,Scheduled,Live,Completed"],["dueDate","Launch / report date","date"],["notes","Details, owner, and next steps","textarea"],["owner","Responsible person"],["reference","Reference / ID"],["location","Location / department"]]},
 nonprofit:{label:"Nonprofit",focus:"Programs, grants, donors, volunteers, fundraising campaigns, and impact reporting",metrics:["Programs", "Donors", "Volunteer shifts"],nav:{'Industry Workspace':"Mission Operations",'Customers':"Donors & Beneficiaries",'Appointments':"Program Calendar"},fields:[["recordTitle","Program / initiative name"],["recordTypeLabel","Record type","select","Program,Grant,Donor,Volunteer shift,Fundraiser,Impact report,Supply request"],["value","Grant / campaign value (USD)","number"],["status","Status","select","Proposed,Funded,Recruiting,Active,Reporting,Completed,Paused"],["dueDate","Program / reporting date","date"],["notes","Details, owner, and next steps","textarea"],["owner","Responsible person"],["reference","Reference / ID"],["location","Location / department"]]},
 retail:{label:"Retail",focus:"Store products, stock levels, purchase orders, sales, returns, suppliers, and promotions",metrics:["Products", "Stock alerts", "Orders"],nav:{'Industry Workspace':"Retail Operations",'Customers':"Customers & Suppliers",'Appointments':"Store Calendar"},fields:[["recordTitle","Product / order name"],["recordTypeLabel","Record type","select","Product,Inventory,Purchase order,Sale,Return,Supplier,Promotion"],["value","Retail / order value (USD)","number"],["status","Status","select","Draft,Listed,In stock,Low stock,Ordered,Shipped,Returned,Discontinued"],["dueDate","Restock / delivery date","date"],["notes","Details, owner, and next steps","textarea"],["owner","Responsible person"],["reference","Reference / ID"],["location","Location / department"]]},
 travel_tourism:{label:"Travel & Tourism",focus:"Trips, itineraries, bookings, suppliers, traveler requests, packages, and departures",metrics:["Trips", "Bookings", "Departures"],nav:{'Industry Workspace':"Travel Desk",'Customers':"Travelers & Suppliers",'Appointments':"Trip Calendar"},fields:[["recordTitle","Trip / itinerary name"],["recordTypeLabel","Record type","select","Trip,Itinerary,Booking,Package,Traveler request,Supplier,Departure"],["value","Package / booking value (USD)","number"],["status","Status","select","Planning,Quoted,Booked,Confirmed,Ready to travel,In progress,Completed,Cancelled"],["dueDate","Departure / return date","date"],["notes","Details, owner, and next steps","textarea"],["owner","Responsible person"],["reference","Reference / ID"],["location","Location / department"]]},
 veterinary:{label:"Veterinary Services",focus:"Appointments, animal-care service records, supply inventory, equipment, and follow-up schedules",metrics:["Appointments", "Care tasks", "Supply items"],nav:{'Industry Workspace':"Veterinary Operations",'Customers':"Pet Owners & Suppliers",'Appointments':"Appointment Calendar"},fields:[["recordTitle","Appointment / service item"],["recordTypeLabel","Record type","select","Appointment,Service,Supply,Equipment,Follow-up,Facility task,Invoice"],["value","Service / supply value (USD)","number"],["status","Status","select","Requested,Booked,Checked in,In service,Follow-up needed,Completed,Cancelled"],["dueDate","Appointment / follow-up date","date"],["notes","Details, owner, and next steps","textarea"],["owner","Responsible person"],["reference","Reference / ID"],["location","Location / department"]]},
 wholesale:{label:"Wholesale & Distribution",focus:"Buyer accounts, catalogs, bulk orders, pricing tiers, inventory allocation, and deliveries",metrics:["Buyer accounts", "Bulk orders", "Allocations"],nav:{'Industry Workspace':"Wholesale Desk",'Customers':"Buyers & Suppliers",'Appointments':"Order Schedule"},fields:[["recordTitle","Buyer / order / catalog item"],["recordTypeLabel","Record type","select","Buyer account,Catalog item,Bulk order,Price tier,Allocation,Shipment,Return"],["value","Wholesale order value (USD)","number"],["status","Status","select","Draft,Quoted,Approved,Allocated,Picking,Packed,Shipped,Delivered"],["dueDate","Quote / shipment date","date"],["notes","Details, owner, and next steps","textarea"],["owner","Responsible person"],["reference","Reference / ID"],["location","Location / department"]]},
 communications:{label:"Communications & PR",focus:"Press contacts, media pitches, announcements, approvals, coverage tracking, and response plans",metrics:["Press contacts", "Pitches", "Coverage"],nav:{'Industry Workspace':"Communications Desk",'Customers':"Media Contacts",'Appointments':"Publishing Calendar"},fields:[["recordTitle","Pitch / announcement title"],["recordTypeLabel","Record type","select","Press contact,Pitch,Announcement,Statement,Approval,Media coverage,Response plan"],["value","Campaign / placement value (USD)","number"],["status","Status","select","Draft,In review,Approved,Sent,Published,Monitoring,Closed"],["dueDate","Release / response date","date"],["notes","Details, owner, and next steps","textarea"],["owner","Responsible person"],["reference","Reference / ID"],["location","Location / department"]]},
 judge:{label:'Judiciary',type:'specialized',focus:'Court administration, case records, hearing schedules, filings, court resources, and procedural workload',metrics:['Open matters','Upcoming hearings','Pending filings'],nav:{'Business Management':'Case Register','Projects & Tasks':'Docket & Filings','Industry Workspace':'Court Administration','Money':'Court Budget','Analytics':'Court Statistics','Customers':'Parties & Contacts','Appointments':'Hearings Calendar','Team & Access':'Court Staff','Business Tools':'Administrative Tools'},fields:[['recordTitle','Case reference / administrative matter'],['recordTypeLabel','Record type','select','Case record,Hearing,Motion,Filed document,Administrative order,Deadline,Appeal'],['value','Administrative fee / budget amount (USD)','number'],['status','Administrative status','select','Intake,Filed,Scheduled,Awaiting document,In review,Completed,Archived'],['dueDate','Hearing / filing / review date','date'],['notes','Procedural or administrative notes (do not enter confidential case details)','textarea'],['caseReference','Case number / reference'],['courtroom','Courtroom / department'],['presidingOfficer','Assigned judicial officer'],['filingType','Filing category'],['nextStep','Next administrative step'],['responsibleClerk','Responsible clerk']]},
 army:{label:'Military Administration',type:'specialized',focus:'Personnel administration, unit readiness, equipment maintenance, supply logistics, training schedules, and resource accountability',metrics:['Personnel records','Equipment items','Open logistics requests'],nav:{'Business Management':'Unit Administration','Projects & Tasks':'Readiness & Task Schedule','Industry Workspace':'Logistics & Equipment','Money':'Budget & Procurement','Analytics':'Readiness Reports','Customers':'Personnel Directory','Appointments':'Training & Maintenance','Team & Access':'Command Staff','Business Tools':'Administrative Tools'},fields:[['recordTitle','Equipment / supply / administrative item'],['recordTypeLabel','Record type','select','Equipment asset,Maintenance request,Supply request,Personnel administration,Training session,Facility,Readiness review'],['value','Replacement / procurement value (USD)','number'],['status','Status','select','Reported,Queued,Assigned,In progress,Awaiting parts,Ready for inspection,Completed,Closed'],['dueDate','Required / scheduled date','date'],['notes','Administrative, maintenance, or logistics notes (no sensitive operational details)','textarea'],['assetId','Asset / inventory identifier'],['unit','Unit / department'],['assignedTeam','Responsible team'],['supplyLevel','Supply status','select','Available,Low,Reorder requested,Unavailable'],['maintenanceType','Maintenance category'],['trainingName','Training / certification name'],['nextReview','Next review date']]},
 private:{label:'General Workspace',focus:'A flexible workspace for projects, services, milestones, contacts, and operations',metrics:['Work items','Milestones','Active records'],nav:{'Industry Workspace':'General Operations','Customers':'Contacts','Appointments':'Calendar'},fields:[['recordTitle','Record name'],['recordTypeLabel','Record type','select','Work item,Milestone,Service,Project,Event,Other'],['value','Estimated value','number'],['status','Status','select','Planned,Active,Waiting,Completed,Cancelled'],['dueDate','Target date','date'],['notes','Notes and next steps','textarea'],['owner','Responsible person'],['priority','Priority','select','Low,Medium,High'],['category','Category'],['reference','Reference / link']]}
};
// BusinessOS workspace directory. Existing profiles remain available;
// founder-focused blueprints below add concrete paths for new small businesses.
const WORKSPACE_BLUEPRINTS = [{"key":"banking","label":"Banking","category":"Financial Services","focus":"Accounts, deposits, lending operations, branch administration, reconciliations, and service requests","metrics":["Accounts","Loans","Service requests"],"recordTypes":["Account","Loan","Deposit","Withdrawal","Reconciliation","Service request"],"specialized":false},{"key":"investment","label":"Investment Management","category":"Financial Services","focus":"Portfolios, investment mandates, research notes, client reporting, and compliance workflows","metrics":["Portfolios","Mandates","Reviews"],"recordTypes":["Portfolio","Mandate","Research note","Review","Client report"],"specialized":false},{"key":"credit_union","label":"Credit Union","category":"Financial Services","focus":"Member services, accounts, lending, branch operations, and community programs","metrics":["Members","Loans","Programs"],"recordTypes":["Member account","Loan","Payment","Branch task","Community program"],"specialized":false},{"key":"mortgage","label":"Mortgage Services","category":"Financial Services","focus":"Applications, document milestones, underwriting administration, closings, and renewals","metrics":["Applications","Closings","Documents"],"recordTypes":["Application","Document","Review","Closing","Renewal"],"specialized":false},{"key":"insurance_brokerage","label":"Insurance Brokerage","category":"Financial Services","focus":"Client policies, quotations, renewals, carrier relationships, and service cases","metrics":["Policies","Quotes","Renewals"],"recordTypes":["Policy","Quote","Renewal","Carrier","Service case"],"specialized":false},{"key":"wealth_advisory","label":"Wealth Advisory","category":"Financial Services","focus":"Client plans, portfolio reviews, service milestones, and reporting schedules","metrics":["Client plans","Reviews","Reports"],"recordTypes":["Client plan","Portfolio review","Report","Meeting","Action item"],"specialized":false},{"key":"payments","label":"Payments & Fintech","category":"Financial Services","focus":"Payment products, merchant onboarding, settlement operations, disputes, and service reliability","metrics":["Merchants","Settlements","Disputes"],"recordTypes":["Merchant","Payment product","Settlement","Dispute","Service incident"],"specialized":false},{"key":"telecommunications","label":"Telecommunications","category":"Technology & Infrastructure","focus":"Network projects, service subscriptions, installations, maintenance, and customer service operations","metrics":["Services","Installations","Network projects"],"recordTypes":["Service","Installation","Network project","Maintenance","Service ticket"],"specialized":false},{"key":"software_company","label":"Software Company","category":"Technology & Infrastructure","focus":"Product releases, subscriptions, customer onboarding, support, and engineering delivery","metrics":["Products","Releases","Support cases"],"recordTypes":["Product","Release","Subscription","Support case","Engineering milestone"],"specialized":false},{"key":"cybersecurity","label":"Cybersecurity Services","category":"Technology & Infrastructure","focus":"Security assessments, client engagements, remediation tracking, training, and policy administration","metrics":["Assessments","Engagements","Remediation items"],"recordTypes":["Assessment","Engagement","Remediation item","Policy","Training"],"specialized":false},{"key":"cloud_services","label":"Cloud Services Provider","category":"Technology & Infrastructure","focus":"Customer environments, service plans, capacity administration, billing, and support operations","metrics":["Environments","Service plans","Tickets"],"recordTypes":["Customer environment","Service plan","Capacity review","Invoice","Support ticket"],"specialized":false},{"key":"it_services","label":"IT Services","category":"Technology & Infrastructure","focus":"Client requests, service agreements, equipment lifecycle, projects, and support queues","metrics":["Service requests","Projects","Assets"],"recordTypes":["Service request","Client project","Equipment asset","Service agreement","Change request"],"specialized":false},{"key":"engineering","label":"Engineering Firm","category":"Professional Services","focus":"Engineering projects, design reviews, technical approvals, deliverables, and resource planning","metrics":["Projects","Reviews","Deliverables"],"recordTypes":["Engineering project","Design review","Technical approval","Deliverable","Resource request"],"specialized":false},{"key":"civil_engineering","label":"Civil Engineering","category":"Professional Services","focus":"Infrastructure designs, site reviews, permits, inspections, project milestones, and consultants","metrics":["Projects","Inspections","Permits"],"recordTypes":["Infrastructure project","Site review","Permit","Inspection","Design package"],"specialized":false},{"key":"architecture_firm","label":"Architecture Firm","category":"Professional Services","focus":"Design commissions, client approvals, drawing sets, consultant coordination, and project stages","metrics":["Projects","Drawing sets","Approvals"],"recordTypes":["Design commission","Drawing set","Client approval","Consultant","Project stage"],"specialized":false},{"key":"accounting_firm","label":"Accounting Firm","category":"Professional Services","focus":"Client engagements, bookkeeping cycles, tax deadlines, reconciliations, and deliverables","metrics":["Engagements","Deadlines","Reconciliations"],"recordTypes":["Client engagement","Bookkeeping cycle","Tax deadline","Reconciliation","Deliverable"],"specialized":false},{"key":"law_firm","label":"Law Firm","category":"Professional Services","focus":"Matter administration, client intake, filing deadlines, document workflows, and billing administration","metrics":["Matters","Deadlines","Filings"],"recordTypes":["Matter","Client intake","Filing deadline","Document","Billing item"],"specialized":false},{"key":"consulting_firm","label":"Management Consulting","category":"Professional Services","focus":"Client engagements, workstreams, recommendations, deliverables, and utilization planning","metrics":["Engagements","Workstreams","Deliverables"],"recordTypes":["Engagement","Workstream","Recommendation","Deliverable","Client review"],"specialized":false},{"key":"recruitment","label":"Recruitment Agency","category":"Professional Services","focus":"Client vacancies, candidate pipelines, interview coordination, placements, and agreements","metrics":["Vacancies","Candidates","Placements"],"recordTypes":["Vacancy","Candidate","Interview","Placement","Client agreement"],"specialized":false},{"key":"translation","label":"Translation Services","category":"Professional Services","focus":"Translation projects, language pairs, reviewer assignments, deadlines, and client approvals","metrics":["Projects","Reviews","Deliveries"],"recordTypes":["Translation project","Language pair","Review","Delivery","Client approval"],"specialized":false},{"key":"photography","label":"Photography Studio","category":"Creative & Media","focus":"Bookings, shoots, editing queues, equipment, deliverables, and licensing","metrics":["Bookings","Shoots","Deliverables"],"recordTypes":["Booking","Photo shoot","Editing task","Equipment","License"],"specialized":false},{"key":"film_production","label":"Film & Video Production","category":"Creative & Media","focus":"Productions, scripts, crew schedules, locations, budgets, post-production, and releases","metrics":["Productions","Shoot days","Deliverables"],"recordTypes":["Production","Script","Crew assignment","Location","Post-production task"],"specialized":false},{"key":"publishing","label":"Publishing House","category":"Creative & Media","focus":"Manuscripts, editorial reviews, rights, production schedules, releases, and royalties","metrics":["Manuscripts","Releases","Rights"],"recordTypes":["Manuscript","Editorial review","Rights agreement","Release","Royalty statement"],"specialized":false},{"key":"music_label","label":"Music Label","category":"Creative & Media","focus":"Artist projects, recording schedules, releases, licensing, distribution, and royalty administration","metrics":["Artists","Releases","Licenses"],"recordTypes":["Artist project","Recording session","Release","License","Royalty statement"],"specialized":false},{"key":"printing","label":"Printing Services","category":"Creative & Media","focus":"Print jobs, proofs, materials, production schedules, deliveries, and equipment maintenance","metrics":["Print jobs","Proofs","Deliveries"],"recordTypes":["Print job","Proof","Material","Production batch","Delivery"],"specialized":false},{"key":"sports_club","label":"Sports Club","category":"Sports & Recreation","focus":"Memberships, facilities, programs, events, equipment, and staff schedules","metrics":["Members","Programs","Events"],"recordTypes":["Membership","Program","Event","Facility","Equipment"],"specialized":false},{"key":"sports_league","label":"Sports League","category":"Sports & Recreation","focus":"Teams, fixtures, venues, registrations, officials, and league administration","metrics":["Teams","Fixtures","Registrations"],"recordTypes":["Team","Fixture","Venue","Registration","Official assignment"],"specialized":false},{"key":"fitness_center","label":"Fitness Center","category":"Sports & Recreation","focus":"Membership plans, classes, trainer schedules, equipment, facilities, and renewals","metrics":["Memberships","Classes","Equipment"],"recordTypes":["Membership","Class","Trainer schedule","Equipment","Facility task"],"specialized":false},{"key":"recreation_center","label":"Recreation Center","category":"Sports & Recreation","focus":"Programs, facility bookings, instructors, equipment, memberships, and community events","metrics":["Programs","Bookings","Events"],"recordTypes":["Program","Facility booking","Instructor","Equipment","Community event"],"specialized":false},{"key":"childcare","label":"Childcare Center","category":"Education & Care","focus":"Enrollment administration, staff schedules, room capacity, supplies, and family communications","metrics":["Enrollments","Staff shifts","Rooms"],"recordTypes":["Enrollment","Staff shift","Room","Supply","Family communication"],"specialized":false},{"key":"school_district","label":"School District","category":"Education & Public Institutions","focus":"School administration, staffing, facilities, budgets, calendars, and district programs","metrics":["Schools","Staffing","Programs"],"recordTypes":["School","Staff assignment","Facility","District program","Calendar item"],"specialized":true},{"key":"university","label":"University","category":"Education & Public Institutions","focus":"Faculties, courses, research administration, facilities, grants, and academic calendars","metrics":["Faculties","Courses","Research projects"],"recordTypes":["Faculty","Course","Research project","Grant","Academic event"],"specialized":true},{"key":"library","label":"Public Library","category":"Education & Public Institutions","focus":"Collections, branches, programs, events, acquisitions, and facility operations","metrics":["Collections","Programs","Branches"],"recordTypes":["Collection","Program","Event","Acquisition","Branch task"],"specialized":true},{"key":"museum","label":"Museum","category":"Education & Public Institutions","focus":"Exhibitions, collections, loans, conservation schedules, events, and visitor services","metrics":["Exhibitions","Collections","Events"],"recordTypes":["Exhibition","Collection item","Loan","Conservation task","Visitor event"],"specialized":true},{"key":"public_archive","label":"Public Archive","category":"Education & Public Institutions","focus":"Records intake, cataloguing, preservation tasks, access requests, and retention schedules","metrics":["Records","Access requests","Preservation tasks"],"recordTypes":["Record series","Access request","Preservation task","Retention review","Catalog entry"],"specialized":true},{"key":"police","label":"Police Department","category":"Public Safety & Government","focus":"Department administration, staffing, training, fleet maintenance, facilities, and public service requests","metrics":["Personnel","Fleet assets","Service requests"],"recordTypes":["Administrative record","Staff assignment","Training","Fleet asset","Public service request"],"specialized":true},{"key":"fire_department","label":"Fire Department","category":"Public Safety & Government","focus":"Station administration, apparatus maintenance, training schedules, supplies, staffing, and inspections","metrics":["Stations","Apparatus","Inspections"],"recordTypes":["Station","Apparatus","Maintenance request","Training session","Inspection"],"specialized":true},{"key":"emergency_medical","label":"Emergency Medical Services","category":"Public Safety & Government","focus":"Service administration, fleet readiness, staffing, equipment maintenance, training, and supply records","metrics":["Fleet assets","Equipment","Training"],"recordTypes":["Service record","Fleet asset","Equipment check","Training","Supply request"],"specialized":true},{"key":"corrections","label":"Corrections Administration","category":"Public Safety & Government","focus":"Facility administration, staffing, maintenance, training, supplies, and compliance records","metrics":["Facilities","Staffing","Compliance items"],"recordTypes":["Facility record","Staff assignment","Maintenance","Training","Compliance review"],"specialized":true},{"key":"coast_guard","label":"Coast Guard Administration","category":"Public Safety & Government","focus":"Personnel administration, vessel maintenance, facilities, logistics, training, and resource accountability","metrics":["Vessels","Maintenance","Supply requests"],"recordTypes":["Vessel asset","Maintenance request","Supply request","Training","Facility"],"specialized":true},{"key":"navy","label":"Navy Administration","category":"Public Safety & Government","focus":"Personnel administration, fleet maintenance, supply accountability, training, and facilities management","metrics":["Assets","Maintenance","Logistics requests"],"recordTypes":["Asset record","Maintenance request","Supply request","Training","Facility"],"specialized":true},{"key":"air_force","label":"Air Force Administration","category":"Public Safety & Government","focus":"Personnel administration, aircraft maintenance records, facilities, training, and procurement administration","metrics":["Aircraft assets","Maintenance","Training"],"recordTypes":["Aircraft asset","Maintenance record","Supply request","Training","Facility"],"specialized":true},{"key":"border_services","label":"Border Services Administration","category":"Public Safety & Government","focus":"Staffing, facility administration, training, equipment inventories, and public service processes","metrics":["Facilities","Personnel","Equipment"],"recordTypes":["Facility","Staff assignment","Training","Equipment","Service process"],"specialized":true},{"key":"customs","label":"Customs Administration","category":"Public Safety & Government","focus":"Administrative declarations, case routing, staff training, facilities, and equipment accountability","metrics":["Declarations","Reviews","Assets"],"recordTypes":["Declaration record","Administrative review","Staff assignment","Equipment","Training"],"specialized":true},{"key":"emergency_management","label":"Emergency Management Agency","category":"Public Safety & Government","focus":"Preparedness plans, public information, resource inventories, training, and recovery administration","metrics":["Preparedness plans","Resources","Exercises"],"recordTypes":["Preparedness plan","Resource inventory","Exercise","Public notice","Recovery task"],"specialized":true},{"key":"intelligence_analysis","label":"Intelligence Analysis Office","category":"Public Safety & Government","focus":"Approved-source research, analytical reports, review workflows, training, and records governance","metrics":["Analytical reports","Research tasks","Reviews"],"recordTypes":["Research task","Analytical report","Source review","Training","Records review"],"specialized":true},{"key":"diplomatic_mission","label":"Diplomatic Mission","category":"Public Administration","focus":"Consular appointments, official visits, facilities, staff administration, and program coordination","metrics":["Appointments","Visits","Programs"],"recordTypes":["Consular appointment","Official visit","Program","Facility task","Staff assignment"],"specialized":true},{"key":"legislature","label":"Legislative Office","category":"Public Administration","focus":"Bills, committee schedules, constituent service requests, hearings, and office administration","metrics":["Bills","Hearings","Constituent requests"],"recordTypes":["Bill record","Committee hearing","Constituent request","Office task","Policy brief"],"specialized":true},{"key":"election_office","label":"Election Administration","category":"Public Administration","focus":"Election calendars, polling location readiness, staffing, materials, and public information","metrics":["Election events","Locations","Materials"],"recordTypes":["Election event","Polling location","Staff assignment","Materials request","Public notice"],"specialized":true},{"key":"city_government","label":"City Government","category":"Public Administration","focus":"Departments, public programs, budgets, service requests, contracts, and council schedules","metrics":["Departments","Service requests","Programs"],"recordTypes":["Department","Public service request","Program","Contract","Council meeting"],"specialized":true},{"key":"state_agency","label":"State Agency","category":"Public Administration","focus":"Programs, grants, regulatory administration, service requests, budgets, and reporting","metrics":["Programs","Grants","Reports"],"recordTypes":["Program","Grant","Service request","Regulatory review","Report"],"specialized":true},{"key":"public_works","label":"Public Works Department","category":"Public Administration","focus":"Infrastructure maintenance, work orders, fleet assets, contractors, and service schedules","metrics":["Work orders","Assets","Projects"],"recordTypes":["Infrastructure work order","Asset","Contractor","Inspection","Service schedule"],"specialized":true},{"key":"transport_authority","label":"Transportation Authority","category":"Public Infrastructure","focus":"Routes, facilities, fleet maintenance, service schedules, projects, and vendor contracts","metrics":["Routes","Facilities","Maintenance"],"recordTypes":["Route","Facility","Fleet asset","Maintenance","Capital project"],"specialized":true},{"key":"airport","label":"Airport Administration","category":"Public Infrastructure","focus":"Terminal facilities, service providers, maintenance, permits, projects, and operational schedules","metrics":["Facilities","Service providers","Maintenance"],"recordTypes":["Terminal facility","Service provider","Maintenance task","Permit","Project"],"specialized":true},{"key":"port_authority","label":"Port Authority","category":"Public Infrastructure","focus":"Berths, facilities, tenants, maintenance, permits, procurement, and port service administration","metrics":["Facilities","Tenants","Permits"],"recordTypes":["Facility","Tenant agreement","Maintenance task","Permit","Procurement request"],"specialized":true},{"key":"water_utility","label":"Water Utility","category":"Public Infrastructure","focus":"Facilities, service connections, maintenance, customer requests, supply planning, and compliance reporting","metrics":["Facilities","Service requests","Maintenance"],"recordTypes":["Facility","Service connection","Maintenance task","Customer request","Compliance report"],"specialized":true},{"key":"electric_utility","label":"Electric Utility","category":"Public Infrastructure","focus":"Assets, maintenance schedules, service connections, procurement, and reliability reporting","metrics":["Assets","Maintenance","Service requests"],"recordTypes":["Grid asset","Maintenance task","Service connection","Procurement request","Reliability report"],"specialized":true},{"key":"waste_management","label":"Waste Management Service","category":"Public Infrastructure","focus":"Routes, fleet assets, service schedules, facilities, contracts, and recycling programs","metrics":["Routes","Fleet assets","Programs"],"recordTypes":["Collection route","Fleet asset","Service schedule","Contract","Recycling program"],"specialized":true},{"key":"space_agency","label":"Space Agency Administration","category":"Science & Research","focus":"Research programs, mission documentation, grants, facilities, procurement, and public reporting","metrics":["Programs","Mission records","Facilities"],"recordTypes":["Research program","Mission record","Facility","Grant","Public report"],"specialized":true},{"key":"observatory","label":"Observatory","category":"Science & Research","focus":"Observation schedules, instrument maintenance, research projects, facility access, and publications","metrics":["Observation programs","Instruments","Projects"],"recordTypes":["Observation program","Instrument","Maintenance task","Research project","Publication"],"specialized":true},{"key":"public_health","label":"Public Health Department","category":"Healthcare & Care","focus":"Programs, facilities, staffing, supplies, reporting schedules, and public information administration","metrics":["Programs","Facilities","Reports"],"recordTypes":["Public health program","Facility","Staff assignment","Supply request","Report"],"specialized":true},{"key":"hospital","label":"Hospital Administration","category":"Healthcare & Care","focus":"Departments, facilities, staffing schedules, equipment maintenance, supply administration, and service capacity","metrics":["Departments","Facilities","Equipment"],"recordTypes":["Department","Facility","Staff schedule","Equipment","Supply request"],"specialized":true},{"key":"medical_clinic","label":"Medical Clinic Administration","category":"Healthcare & Care","focus":"Appointments, facilities, staffing, equipment, supplies, and administrative service workflows","metrics":["Appointments","Staff schedules","Equipment"],"recordTypes":["Appointment slot","Staff schedule","Equipment","Supply request","Facility task"],"specialized":true},{"key":"dental_practice","label":"Dental Practice","category":"Healthcare & Care","focus":"Appointments, treatment room schedules, equipment maintenance, supplies, and billing administration","metrics":["Appointments","Rooms","Supplies"],"recordTypes":["Appointment","Treatment room","Equipment","Supply","Billing item"],"specialized":true},{"key":"pharmacy","label":"Pharmacy Operations","category":"Healthcare & Care","focus":"Inventory, supplier orders, prescriptions workflow administration, staffing, and compliance dates","metrics":["Inventory","Supplier orders","Compliance dates"],"recordTypes":["Inventory item","Supplier order","Staff shift","Compliance review","Equipment"],"specialized":true},{"key":"medical_laboratory","label":"Medical Laboratory Administration","category":"Healthcare & Care","focus":"Sample workflow administration, equipment maintenance, supplies, quality reviews, and accreditation schedules","metrics":["Work batches","Equipment","Quality reviews"],"recordTypes":["Work batch","Equipment","Supply","Quality review","Accreditation task"],"specialized":true},{"key":"clinical_research","label":"Clinical Research Organization","category":"Healthcare & Care","focus":"Study administration, approvals tracking, site coordination, document control, and milestone reporting","metrics":["Studies","Approvals","Sites"],"recordTypes":["Study","Approval milestone","Research site","Document","Report"],"specialized":true},{"key":"rehabilitation","label":"Rehabilitation Center","category":"Healthcare & Care","focus":"Programs, appointments, staff schedules, facilities, equipment, and service plans","metrics":["Programs","Appointments","Equipment"],"recordTypes":["Program","Appointment","Staff schedule","Equipment","Facility task"],"specialized":true},{"key":"senior_care","label":"Senior Care Facility","category":"Healthcare & Care","focus":"Facility operations, staffing, activities, supplies, maintenance, and family communication administration","metrics":["Facilities","Staffing","Activities"],"recordTypes":["Facility","Staff shift","Activity","Supply","Maintenance task"],"specialized":true},{"key":"pharmaceutical","label":"Pharmaceutical Company","category":"Healthcare & Life Sciences","focus":"Product development administration, quality systems, manufacturing schedules, suppliers, and regulatory milestones","metrics":["Products","Quality reviews","Milestones"],"recordTypes":["Product","Quality review","Production batch","Supplier","Regulatory milestone"],"specialized":false},{"key":"laboratory","label":"Research Laboratory","category":"Science & Research","focus":"Research projects, equipment, materials, safety training, facilities, and publication milestones","metrics":["Projects","Equipment","Milestones"],"recordTypes":["Research project","Equipment","Material","Training","Publication"],"specialized":false},{"key":"environmental_services","label":"Environmental Services","category":"Science & Environment","focus":"Field projects, inspections, sampling schedules, equipment, permits, and reporting deliverables","metrics":["Projects","Inspections","Permits"],"recordTypes":["Field project","Inspection","Sampling event","Equipment","Permit"],"specialized":false},{"key":"energy_company","label":"Energy Company","category":"Energy & Utilities","focus":"Assets, projects, maintenance schedules, procurement, contracts, and performance reporting","metrics":["Assets","Projects","Maintenance"],"recordTypes":["Energy asset","Project","Maintenance task","Procurement","Performance report"],"specialized":false},{"key":"mining","label":"Mining Operations Administration","category":"Energy & Utilities","focus":"Sites, equipment maintenance, workforce schedules, procurement, environmental reporting, and production records","metrics":["Sites","Equipment","Reports"],"recordTypes":["Site","Equipment","Maintenance","Workforce schedule","Environmental report"],"specialized":false},{"key":"oil_gas","label":"Oil & Gas Administration","category":"Energy & Utilities","focus":"Facilities, equipment maintenance, supplier contracts, workforce scheduling, and compliance records","metrics":["Facilities","Assets","Compliance"],"recordTypes":["Facility","Asset","Maintenance task","Supplier contract","Compliance review"],"specialized":false},{"key":"forestry","label":"Forestry Management","category":"Agriculture & Environment","focus":"Land parcels, planting programs, equipment, permits, inspections, and sustainability reporting","metrics":["Land parcels","Programs","Inspections"],"recordTypes":["Land parcel","Planting program","Equipment","Permit","Inspection"],"specialized":false},{"key":"fisheries","label":"Fisheries Management","category":"Agriculture & Environment","focus":"Licenses, vessels, landing records, inspections, quotas administration, and sustainability programs","metrics":["Licenses","Vessels","Inspections"],"recordTypes":["License","Vessel","Landing record","Inspection","Program"],"specialized":false},{"key":"food_processing","label":"Food Processing","category":"Manufacturing & Supply","focus":"Production batches, ingredients, quality checks, equipment, supplier orders, and dispatch","metrics":["Batches","Ingredients","Quality checks"],"recordTypes":["Production batch","Ingredient","Quality check","Equipment","Dispatch"],"specialized":false},{"key":"textile","label":"Textile & Apparel Manufacturing","category":"Manufacturing & Supply","focus":"Materials, production orders, patterns, quality checks, inventory, and supplier coordination","metrics":["Materials","Production orders","Quality checks"],"recordTypes":["Material","Production order","Pattern","Quality check","Supplier"],"specialized":false},{"key":"pharmaceutical_distribution","label":"Pharmaceutical Distribution","category":"Manufacturing & Supply","focus":"Inventory, supplier lots, order fulfillment, quality documentation, delivery schedules, and compliance dates","metrics":["Inventory","Orders","Quality documents"],"recordTypes":["Inventory lot","Supplier order","Fulfillment","Quality document","Compliance date"],"specialized":false},{"key":"warehouse","label":"Warehouse Operations","category":"Manufacturing & Supply","focus":"Storage locations, inbound receipts, pick lists, inventory movements, equipment, and dispatch","metrics":["Locations","Receipts","Dispatches"],"recordTypes":["Storage location","Inbound receipt","Pick list","Inventory movement","Dispatch"],"specialized":false},{"key":"fleet_management","label":"Fleet Management","category":"Transportation & Supply","focus":"Vehicles, maintenance schedules, driver assignments, fuel records, inspections, and replacements","metrics":["Vehicles","Maintenance","Inspections"],"recordTypes":["Vehicle","Maintenance task","Driver assignment","Fuel record","Inspection"],"specialized":false},{"key":"maritime_services","label":"Maritime Services","category":"Transportation & Supply","focus":"Vessel services, berth bookings, maintenance, supplier coordination, and service documentation","metrics":["Vessels","Bookings","Maintenance"],"recordTypes":["Vessel","Berth booking","Maintenance task","Supplier","Service document"],"specialized":false},{"key":"freight_forwarding","label":"Freight Forwarding","category":"Transportation & Supply","focus":"Freight bookings, customs documents, carrier coordination, shipment milestones, and invoices","metrics":["Bookings","Documents","Shipments"],"recordTypes":["Freight booking","Shipping document","Carrier","Shipment milestone","Invoice"],"specialized":false},{"key":"property_management","label":"Property Management","category":"Real Estate & Facilities","focus":"Properties, leases, maintenance requests, inspections, vendors, and tenant communications","metrics":["Properties","Leases","Maintenance"],"recordTypes":["Property","Lease","Maintenance request","Inspection","Vendor"],"specialized":false},{"key":"facility_management","label":"Facilities Management","category":"Real Estate & Facilities","focus":"Buildings, work orders, inspections, service contracts, assets, and maintenance schedules","metrics":["Buildings","Work orders","Inspections"],"recordTypes":["Building","Work order","Inspection","Service contract","Asset"],"specialized":false},{"key":"interior_design","label":"Interior Design Studio","category":"Creative & Professional","focus":"Design projects, client approvals, material selections, budgets, vendor orders, and installation schedules","metrics":["Projects","Selections","Installations"],"recordTypes":["Design project","Client approval","Material selection","Vendor order","Installation"],"specialized":false},{"key":"business_brokerage","label":"Business Brokerage","category":"Professional Services","focus":"Business listings, seller preparation, buyer enquiries, valuation milestones, and transaction administration","metrics":["Listings","Enquiries","Transactions"],"recordTypes":["Business listing","Seller engagement","Buyer enquiry","Valuation milestone","Transaction checklist"],"specialized":true},{"key":"event_management","label":"Event Management","category":"Creative & Professional","focus":"Event briefs, venues, suppliers, schedules, budgets, registrations, and post-event reviews","metrics":["Events","Bookings","Suppliers"],"recordTypes":["Event brief","Venue booking","Supplier","Run sheet","Post-event review"],"specialized":true},{"key":"conference_venue","label":"Conference & Venue Operations","category":"Real Estate & Facilities","focus":"Venue calendars, room setups, equipment, service requests, event schedules, and client coordination","metrics":["Events","Rooms","Service requests"],"recordTypes":["Event booking","Room setup","Equipment request","Service request","Client review"],"specialized":true},{"key":"wedding_planning","label":"Wedding Planning","category":"Creative & Professional","focus":"Client plans, vendor coordination, milestone schedules, budgets, guest services, and event-day checklists","metrics":["Events","Vendors","Milestones"],"recordTypes":["Wedding plan","Vendor","Planning milestone","Budget item","Event-day task"],"specialized":true},{"key":"charity_fundraising","label":"Charity & Fundraising","category":"Community & Public Benefit","focus":"Fundraising campaigns, donations administration, event coordination, grant deadlines, and impact reporting","metrics":["Campaigns","Events","Reports"],"recordTypes":["Fundraising campaign","Donation record","Fundraising event","Grant deadline","Impact report"],"specialized":true},{"key":"membership_association","label":"Membership Association","category":"Community & Public Benefit","focus":"Member services, renewals, committees, events, communications, and governance administration","metrics":["Members","Renewals","Events"],"recordTypes":["Member record","Renewal","Committee action","Member event","Governance item"],"specialized":true},{"key":"religious_organization_admin","label":"Community Organization Administration","category":"Community & Public Benefit","focus":"Facility schedules, community programs, volunteer coordination, budgets, and administration","metrics":["Programs","Volunteers","Facilities"],"recordTypes":["Community program","Volunteer assignment","Facility booking","Budget item","Administrative task"],"specialized":true},{"key":"art_gallery","label":"Art Gallery","category":"Arts, Culture & Education","focus":"Exhibitions, artists, artwork inventory, consignments, sales administration, and installation schedules","metrics":["Exhibitions","Artwork","Installations"],"recordTypes":["Exhibition","Artist","Artwork record","Consignment","Installation task"],"specialized":true},{"key":"architecture_construction_admin","label":"Building Design & Construction Administration","category":"Real Estate & Facilities","focus":"Design packages, contractor coordination, approvals, procurement, site milestones, and handover","metrics":["Projects","Approvals","Handover items"],"recordTypes":["Building project","Design package","Contractor","Approval","Handover item"],"specialized":true},{"key":"landscaping","label":"Landscaping Services","category":"Property & Field Services","focus":"Client sites, landscape projects, materials, crew schedules, equipment, and maintenance visits","metrics":["Sites","Projects","Visits"],"recordTypes":["Client site","Landscape project","Material order","Crew assignment","Maintenance visit"],"specialized":true},{"key":"cleaning_services","label":"Cleaning Services","category":"Property & Field Services","focus":"Service contracts, site schedules, cleaning teams, supplies, inspections, and client requests","metrics":["Sites","Work orders","Inspections"],"recordTypes":["Service contract","Site schedule","Work order","Supply request","Inspection"],"specialized":true},{"key":"pest_management","label":"Pest Management Services","category":"Property & Field Services","focus":"Service visits, site records, equipment checks, customer requests, and compliance documentation","metrics":["Service visits","Sites","Documents"],"recordTypes":["Service visit","Site record","Equipment check","Customer request","Compliance document"],"specialized":true},{"key":"security_services_admin","label":"Security Services Administration","category":"Property & Field Services","focus":"Service contracts, site coverage plans, staff assignments, equipment registers, and incident administration","metrics":["Contracts","Sites","Assignments"],"recordTypes":["Service contract","Site coverage plan","Staff assignment","Equipment register","Incident report"],"specialized":true},{"key":"automotive_dealership","label":"Automotive Dealership","category":"Retail & Customer Services","focus":"Vehicle inventory, enquiries, test-drive schedules, sales administration, service bookings, and supplier records","metrics":["Vehicles","Enquiries","Service bookings"],"recordTypes":["Vehicle listing","Customer enquiry","Test-drive booking","Sales record","Service booking"],"specialized":true},{"key":"vehicle_rental","label":"Vehicle Rental","category":"Retail & Customer Services","focus":"Fleet availability, rental bookings, vehicle inspections, maintenance schedules, and customer service cases","metrics":["Vehicles","Bookings","Inspections"],"recordTypes":["Vehicle","Rental booking","Vehicle inspection","Maintenance task","Customer case"],"specialized":true},{"key":"repair_shop","label":"Repair & Maintenance Shop","category":"Retail & Customer Services","focus":"Repair orders, customer approvals, parts, technician assignments, quality checks, and collection schedules","metrics":["Repair orders","Parts","Technicians"],"recordTypes":["Repair order","Customer approval","Part request","Technician assignment","Quality check"],"specialized":true},{"key":"electronics_retail","label":"Electronics Retail","category":"Retail & Customer Services","focus":"Product catalogues, stock, supplier orders, sales campaigns, returns administration, and service requests","metrics":["Products","Orders","Returns"],"recordTypes":["Product","Stock record","Supplier order","Sales campaign","Return case"],"specialized":true},{"key":"grocery_retail","label":"Grocery Retail","category":"Retail & Customer Services","focus":"Product categories, stock rotation, supplier deliveries, promotions, store tasks, and waste tracking","metrics":["Categories","Deliveries","Store tasks"],"recordTypes":["Product category","Stock rotation","Supplier delivery","Promotion","Store task"],"specialized":true},{"key":"fashion_retail","label":"Fashion Retail","category":"Retail & Customer Services","focus":"Collections, sizes and variants, seasonal buying, stock allocation, sales campaigns, and returns","metrics":["Collections","Stock lines","Campaigns"],"recordTypes":["Collection","Product variant","Buying order","Stock allocation","Sales campaign"],"specialized":true},{"key":"ecommerce_operations","label":"E-commerce Operations","category":"Retail & Customer Services","focus":"Online catalogue operations, order exceptions, fulfilment coordination, returns, promotions, and service levels","metrics":["Orders","Fulfilment","Returns"],"recordTypes":["Catalogue item","Order exception","Fulfilment batch","Return case","Promotion"],"specialized":true},{"key":"subscription_business","label":"Subscription Business","category":"Technology & Infrastructure","focus":"Subscription plans, renewals, customer onboarding, service usage reviews, cancellations, and retention operations","metrics":["Plans","Renewals","Customer reviews"],"recordTypes":["Subscription plan","Renewal","Onboarding task","Usage review","Service request"],"specialized":true},{"key":"data_analytics_agency","label":"Data & Analytics Agency","category":"Technology & Infrastructure","focus":"Client analytics engagements, data requests, reporting milestones, quality reviews, and delivery schedules","metrics":["Engagements","Data requests","Reports"],"recordTypes":["Analytics engagement","Data request","Report","Quality review","Delivery milestone"],"specialized":true},{"key":"ai_services_agency","label":"AI Services Agency","category":"Technology & Infrastructure","focus":"Client projects, model evaluation plans, data governance tasks, deployment reviews, and service documentation","metrics":["Projects","Evaluations","Reviews"],"recordTypes":["AI project","Evaluation plan","Data governance task","Deployment review","Service document"],"specialized":true},{"key":"research_institute","label":"Research Institute","category":"Science & Research","focus":"Research programs, funding administration, ethics approvals tracking, facilities, publications, and collaboration milestones","metrics":["Programs","Approvals","Publications"],"recordTypes":["Research program","Funding record","Approval milestone","Facility request","Publication"],"specialized":true},{"key":"university_department","label":"University Department","category":"Arts, Culture & Education","focus":"Academic programs, course administration, department budgets, facilities, committees, and research coordination","metrics":["Programs","Courses","Committee actions"],"recordTypes":["Academic program","Course","Budget item","Facility request","Committee action"],"specialized":true},{"key":"training_provider","label":"Professional Training Provider","category":"Arts, Culture & Education","focus":"Training courses, instructor schedules, enrolments administration, learning materials, and certification milestones","metrics":["Courses","Sessions","Certifications"],"recordTypes":["Training course","Instructor session","Enrolment record","Learning material","Certification milestone"],"specialized":true},{"key":"online_education","label":"Online Education Provider","category":"Arts, Culture & Education","focus":"Digital courses, content releases, learner support queues, instructor assignments, and course quality reviews","metrics":["Courses","Content releases","Support cases"],"recordTypes":["Online course","Content release","Support case","Instructor assignment","Quality review"],"specialized":true},{"key":"school_administration","label":"School Administration","category":"Arts, Culture & Education","focus":"School programs, facilities, procurement, events, staffing administration, and operational improvement tasks","metrics":["Programs","Facilities","Events"],"recordTypes":["School program","Facility task","Procurement request","School event","Improvement task"],"specialized":true},{"key":"travel_agency","label":"Travel Agency","category":"Hospitality & Travel","focus":"Trip enquiries, itineraries, supplier bookings, customer requests, travel documents, and departure checklists","metrics":["Trips","Bookings","Customer requests"],"recordTypes":["Trip enquiry","Itinerary","Supplier booking","Customer request","Departure checklist"],"specialized":true},{"key":"tour_operator","label":"Tour Operator","category":"Hospitality & Travel","focus":"Tours, departures, guides, transport partners, capacity planning, customer feedback, and safety administration","metrics":["Tours","Departures","Guides"],"recordTypes":["Tour product","Departure","Guide assignment","Transport partner","Customer feedback"],"specialized":true},{"key":"hotel_operations","label":"Hotel Operations","category":"Hospitality & Travel","focus":"Room inventory, reservations administration, housekeeping coordination, maintenance, guest requests, and service reviews","metrics":["Rooms","Reservations","Guest requests"],"recordTypes":["Room record","Reservation task","Housekeeping task","Maintenance request","Guest service request"],"specialized":true},{"key":"catering","label":"Catering Services","category":"Hospitality & Travel","focus":"Event orders, menus, ingredient procurement, kitchen schedules, delivery logistics, and client approvals","metrics":["Event orders","Menus","Deliveries"],"recordTypes":["Catering order","Menu plan","Ingredient order","Kitchen schedule","Delivery"],"specialized":true},{"key":"agriculture_farm","label":"Farm Operations","category":"Agriculture & Environment","focus":"Fields, crop plans, equipment, seasonal tasks, supplier orders, harvest records, and sustainability reporting","metrics":["Fields","Crop plans","Harvest records"],"recordTypes":["Field record","Crop plan","Equipment task","Supplier order","Harvest record"],"specialized":true},{"key":"food_distribution","label":"Food Distribution","category":"Manufacturing & Supply","focus":"Cold-chain administration, supplier lots, warehouse receipts, customer orders, dispatch schedules, and quality records","metrics":["Lots","Orders","Dispatches"],"recordTypes":["Supplier lot","Warehouse receipt","Customer order","Dispatch","Quality record"],"specialized":true},{"key":"renewable_energy","label":"Renewable Energy Operations","category":"Energy & Utilities","focus":"Generation assets, maintenance schedules, project delivery, supplier contracts, performance reviews, and sustainability reporting","metrics":["Assets","Projects","Performance reviews"],"recordTypes":["Generation asset","Maintenance schedule","Energy project","Supplier contract","Performance review"],"specialized":true},{"key":"logistics_last_mile","label":"Last-Mile Logistics","category":"Transportation & Supply","focus":"Delivery zones, dispatch batches, driver assignments, customer delivery cases, fleet availability, and service performance","metrics":["Delivery zones","Dispatches","Delivery cases"],"recordTypes":["Delivery zone","Dispatch batch","Driver assignment","Delivery case","Service review"],"specialized":true},{"key":"procurement_office","label":"Procurement Office","category":"Manufacturing & Supply","focus":"Purchase requests, supplier evaluations, sourcing events, contract renewals, approvals, and spend visibility","metrics":["Requests","Suppliers","Approvals"],"recordTypes":["Purchase request","Supplier evaluation","Sourcing event","Contract renewal","Approval"],"specialized":true},{"key":"quality_assurance","label":"Quality Assurance Office","category":"Manufacturing & Supply","focus":"Quality plans, inspections, nonconformance tracking, corrective actions, audits, and document reviews","metrics":["Quality plans","Inspections","Corrective actions"],"recordTypes":["Quality plan","Inspection","Nonconformance","Corrective action","Document review"],"specialized":true},{"key":"performing_arts_venue","label":"Performing Arts Venue","category":"Arts, Culture & Education","focus":"Performances, venue bookings, production schedules, technical requests, artist coordination, and audience programs","metrics":["Performances","Bookings","Production tasks"],"recordTypes":["Performance","Venue booking","Production schedule","Technical request","Audience program"],"specialized":true},{"key":"insurance_claims_operations","label":"Insurance Claims Operations","category":"Financial Services","focus":"Claims intake administration, document milestones, adjuster assignments, review queues, settlement tracking, and renewal follow-ups","metrics":["Claims","Reviews","Settlements"],"recordTypes":["Claim intake","Document milestone","Adjuster assignment","Review decision","Settlement record"],"specialized":true}];
const FOUNDER_WORKSPACES = [
 {key:'startup_launchpad',label:'Startup Launchpad',category:'Startup & Small Business',audience:'first-time founders who want a steady path from an idea to a first paying customer',focus:'Test a customer problem, check the costs, try a small offer, and learn from the first sale',metrics:['Customer conversations','Offer tests','First sales'],recordTypes:['Customer conversation','Offer test','Cost check','First sale','Launch milestone'],specialized:true,nav:{'Business Management':'Company Checklist','Projects & Tasks':'Launch Milestones','Industry Workspace':'Startup Plan','Money':'Income & Costs','Customers':'Customer Conversations'},steps:['Choose one kind of customer and one problem worth solving. Write down what you know and what you still need to find out.','Talk with a few likely customers and test one small offer. Record what people did, not only what they said.','Track the price and delivery cost, then review the first sale before spending more or expanding.'],fields:[['recordTitle','Name this test or next step'],['recordTypeLabel','Work item','select','Customer conversation,Offer test,Cost check,First sale,Launch milestone'],['status','Status','select','Idea,To schedule,Testing,Has evidence,Change needed,Done'],['dueDate','Next check-in','date'],['customerGroup','Who is this for?'],['problem','What problem are you checking?','textarea'],['evidence','What happened or what did you learn?','textarea'],['testPrice','Test price (USD)','number'],['deliveryCost','Cost to deliver (USD)','number'],['nextStep','Smallest useful next step','textarea'],['owner','Person responsible'],['notes','Other notes','textarea']]},
 {key:'furniture_resale',label:'Furniture Resale & Flipping',category:'Startup & Small Business',audience:'people buying, cleaning, repairing, listing, and reselling couches or other furniture',focus:'Keep each piece moving from source to sale while tracking the costs that affect its margin',metrics:['Pieces sourced','Listings','Completed sales'],recordTypes:['Furniture item','Marketplace listing','Pickup or delivery','Cleaning or repair','Sale'],specialized:true,nav:{'Business Management':'Item Records','Projects & Tasks':'Pickup & Delivery','Industry Workspace':'Furniture Inventory','Money':'Purchase & Sale Costs','Customers':'Buyer Inquiries'},steps:['Record the item, its condition, source, and purchase cost before pickup.','Add cleaning, repair, and delivery costs; set an asking price and record where it is listed.','When it sells, enter the sale in Money and compare the cleared income with the costs for that item.'],fields:[['recordTitle','Furniture item'],['recordTypeLabel','Record type','select','Furniture item,Marketplace listing,Pickup or delivery,Cleaning or repair,Sale'],['condition','Condition','select','Ready to list,Needs cleaning,Needs repair,Parts only,Unsellable'],['source','Where did you find it?'],['purchaseCost','Purchase cost (USD)','number'],['repairCost','Cleaning or repair cost (USD)','number'],['askingPrice','Asking price (USD)','number'],['salePrice','Final sale price (USD)','number'],['channel','Listing channel','select','Facebook Marketplace,Craigslist,OfferUp,Local group,Other'],['status','Status','select','Looking,Pickup arranged,Preparing,Listed,Reserved,Sold,Delivered,Passed'],['dueDate','Pickup or delivery date','date'],['location','Storage or pickup area'],['owner','Person responsible'],['notes','Measurements, condition details, and buyer arrangements','textarea']]},
 {key:'marketplace_resale',label:'Marketplace Resale',category:'Startup & Small Business',audience:'new sellers sourcing everyday goods and reselling them through local or online marketplaces',focus:'Check an item’s total cost, listing price, selling fees, postage, and completed-sale result',metrics:['Items sourced','Active listings','Completed orders'],recordTypes:['Item to source','Marketplace listing','Order','Shipping or pickup','Return or issue'],specialized:true,nav:{'Business Management':'Item Catalog','Projects & Tasks':'Listings & Orders','Industry Workspace':'Resale Desk','Money':'Sales & Costs','Customers':'Buyer Messages'},steps:['Pick one product category and note the usual sold price before buying stock.','Record purchase, repair, fees, and shipping separately; list only items you can describe honestly.','After each sale, compare the money received with the full cost and update what you will buy next.'],fields:[['recordTitle','Item or listing'],['recordTypeLabel','Record type','select','Item to source,Marketplace listing,Order,Shipping or pickup,Return or issue'],['category','Product category'],['condition','Condition','select','New,Like new,Good,Used,Needs repair'],['purchaseCost','Purchase cost (USD)','number'],['listingPrice','Listing price (USD)','number'],['sellingFees','Marketplace fees (USD)','number'],['shippingCost','Shipping or delivery cost (USD)','number'],['channel','Marketplace','select','eBay,Etsy,Facebook Marketplace,Craigslist,OfferUp,Other'],['status','Status','select','Researching,In stock,Listed,Reserved,Sold,Shipped,Delivered,Returned'],['dueDate','Ship or pickup date','date'],['notes','Item details and next step','textarea']]},
 {key:'economic_scenarios',label:'Economic Scenario Research',category:'Startup & Small Business',audience:'people who track economic data and want to compare possible outcomes for a business decision',focus:'Keep sources, assumptions, dates, and competing scenarios together so a forecast can be reviewed later',metrics:['Indicators tracked','Scenarios written','Forecast reviews'],recordTypes:['Economic indicator','Scenario','Data release','Forecast review','Source note'],specialized:true,nav:{'Business Management':'Research Questions','Projects & Tasks':'Review Dates','Industry Workspace':'Scenario Notebook','Money':'Assumptions','Customers':'Sources & Experts'},steps:['Write one narrow question and choose a time horizon. Save the source and date for each indicator.','Describe at least two plausible scenarios, what would support each one, and what could prove you wrong.','At the review date, record what actually happened and compare it with your earlier assumptions.'],fields:[['recordTitle','Question, indicator, or scenario'],['recordTypeLabel','Record type','select','Economic indicator,Scenario,Data release,Forecast review,Source note'],['question','Question being studied','textarea'],['indicator','Indicator or data series'],['observedValue','Observed value','number'],['unit','Unit or comparison period'],['source','Source and release date'],['scenario','Scenario and assumptions','textarea'],['confidence','Confidence','select','Low,Medium,High'],['status','Status','select','Question,Watching,Scenario drafted,Under review,Reviewed,Archived'],['dueDate','Review date','date'],['whatWouldChangeYourView','What evidence would change your view?','textarea'],['outcome','Observed outcome at review','textarea'],['notes','Other notes','textarea']]},
 {key:'local_service_startup',label:'Local Service Business',category:'Startup & Small Business',audience:'people starting a one-person or small local service such as cleaning, organizing, yard work, or repairs',focus:'Define a clear service, schedule jobs, track time and direct costs, and invite repeat work',metrics:['Service packages','Open bookings','Completed jobs'],recordTypes:['Service package','Customer lead','Job booking','Completed job','Repeat follow-up'],specialized:true,nav:{'Business Management':'Service Records','Projects & Tasks':'Jobs & Follow-ups','Industry Workspace':'Service Calendar','Money':'Job Income & Costs','Customers':'Customer List'},steps:['Write down the service, service area, time needed, and what the price includes.','For every booking, record the customer, agreed scope, date, expected costs, and next step.','After the job, record the actual income and expenses, then schedule a follow-up if it makes sense.'],fields:[['recordTitle','Service or job'],['recordTypeLabel','Record type','select','Service package,Customer lead,Job booking,Completed job,Repeat follow-up'],['service','What service is included?','textarea'],['serviceArea','Service area'],['customer','Customer or lead'],['quotedPrice','Quoted price (USD)','number'],['expectedHours','Expected hours','number'],['directCost','Expected supplies or travel cost (USD)','number'],['status','Status','select','New lead,Quote sent,Booked,In progress,Completed,Invoiced,Paid,Follow-up'],['dueDate','Job or follow-up date','date'],['owner','Person doing the work'],['notes','Scope and next step','textarea']]},
 {key:'handmade_goods',label:'Handmade Goods Seller',category:'Startup & Small Business',audience:'makers who sell small batches of handmade products and need to price materials, labor, and shipping',focus:'Plan batches, keep product listings current, and learn which items sell at a workable price',metrics:['Products','Batches','Orders'],recordTypes:['Product idea','Material purchase','Production batch','Product listing','Customer order'],specialized:true,nav:{'Business Management':'Product Catalog','Projects & Tasks':'Batches & Orders','Industry Workspace':'Workshop Desk','Money':'Materials & Sales','Customers':'Orders & Customers'},steps:['Choose a small product range and write down material, packaging, and labor needs.','Make a small batch and record the actual time and cost before setting the price.','Track orders, shipping, and customer feedback; restock products that sell at a sustainable margin.'],fields:[['recordTitle','Product, batch, or order'],['recordTypeLabel','Record type','select','Product idea,Material purchase,Production batch,Product listing,Customer order'],['productType','Product type'],['materialsCost','Materials cost per item (USD)','number'],['laborMinutes','Making time per item (minutes)','number'],['packagingCost','Packaging cost per item (USD)','number'],['price','Selling price (USD)','number'],['salesChannel','Sales channel','select','Online shop,Marketplace,Market stall,Wholesale,Other'],['status','Status','select','Idea,Costing,Ready to make,In production,Listed,Ordered,Shipped,Completed'],['dueDate','Batch or ship date','date'],['quantity','Quantity','number'],['notes','Materials, variation, and customer feedback','textarea']]},
 {key:'digital_products',label:'Digital Product Seller',category:'Startup & Small Business',audience:'people selling a useful download, template, guide, or self-paced course online',focus:'Build a small product for a specific customer, test the offer, and track sales and support',metrics:['Product drafts','Launch tests','Orders'],recordTypes:['Customer problem','Product version','Offer test','Order or refund','Support issue'],specialized:true,nav:{'Business Management':'Product Plan','Projects & Tasks':'Build & Launch','Industry Workspace':'Digital Product Desk','Money':'Sales & Fees','Customers':'Buyer Feedback'},steps:['Choose a specific problem and ask potential buyers how they handle it today.','Make the smallest useful version and test the price and product page with real people.','Track paid orders, fees, refunds, and support requests; update the product based on recurring feedback.'],fields:[['recordTitle','Problem, product, or launch task'],['recordTypeLabel','Record type','select','Customer problem,Product version,Offer test,Order or refund,Support issue'],['customer','Who is it for?'],['problem','What problem does it help with?','textarea'],['productFormat','Format','select','Template,Guide,Download,Course,Other'],['price','Price (USD)','number'],['platformFees','Platform fees (USD)','number'],['status','Status','select','Researching,Drafting,Testing,Ready to launch,Live,Needs update,Archived'],['dueDate','Next review or launch date','date'],['feedback','What buyers said','textarea'],['notes','Next step','textarea']]},
 {key:'mobile_detailing',label:'Mobile Car Detailing',category:'Startup & Small Business',audience:'detailers who travel to customers and need to manage packages, travel, bookings, and supplies',focus:'Keep service packages, appointment details, travel costs, and repeat-customer follow-ups in one place',metrics:['Service packages','Upcoming bookings','Completed details'],recordTypes:['Service package','Customer booking','Detailing job','Supply purchase','Repeat follow-up'],specialized:true,nav:{'Business Management':'Package List','Projects & Tasks':'Bookings & Follow-ups','Industry Workspace':'Detailing Schedule','Money':'Job Income & Costs','Customers':'Vehicle Owners'},steps:['Set two or three packages with clear inclusions and a realistic time estimate.','For each booking, capture the address area, vehicle, package, travel, and supply needs.','After the job, log the payment and direct costs, then ask whether a follow-up is wanted.'],fields:[['recordTitle','Package, booking, or job'],['recordTypeLabel','Record type','select','Service package,Customer booking,Detailing job,Supply purchase,Repeat follow-up'],['vehicle','Vehicle type'],['package','Package and included work','textarea'],['customer','Customer'],['serviceArea','Service area'],['price','Quoted or paid price (USD)','number'],['travelCost','Travel cost (USD)','number'],['supplyCost','Supply cost (USD)','number'],['status','Status','select','Inquiry,Quote sent,Booked,On the way,In progress,Completed,Paid,Follow-up'],['dueDate','Appointment date','date'],['notes','Access instructions and next step','textarea']]},
 {key:'popup_food_vendor',label:'Pop-Up Food Vendor',category:'Startup & Small Business',audience:'small food sellers testing menus at markets, fairs, and temporary events',focus:'Plan each event’s menu, prep quantities, ingredient costs, sales, and leftover stock',metrics:['Menu items','Events booked','Events reviewed'],recordTypes:['Menu item','Event booking','Prep batch','Sales day','Waste review'],specialized:true,nav:{'Business Management':'Menu & Supplier Records','Projects & Tasks':'Event Prep','Industry Workspace':'Event Desk','Money':'Event Income & Costs','Customers':'Customer Feedback'},steps:['Choose a short menu and price each item using ingredient and packaging costs.','For each event, plan a small quantity, record the booking details, and note any requirements to check.','After the event, record sales and leftovers and adjust the next prep plan.'],fields:[['recordTitle','Menu item or event'],['recordTypeLabel','Record type','select','Menu item,Event booking,Prep batch,Sales day,Waste review'],['menuItem','Menu item'],['ingredientCost','Ingredient cost per serving (USD)','number'],['packagingCost','Packaging cost per serving (USD)','number'],['sellingPrice','Selling price (USD)','number'],['plannedQuantity','Planned quantity','number'],['eventLocation','Event or market'],['status','Status','select','Menu draft,Cost checked,Booked,Preparing,Serving,Closed,Reviewed'],['dueDate','Event date','date'],['soldQuantity','Quantity sold','number'],['leftoverQuantity','Leftover quantity','number'],['notes','Prep notes and next change','textarea']]},
 {key:'pet_care_services',label:'Pet Care Services',category:'Startup & Small Business',audience:'people offering pet sitting, walking, grooming, or other non-medical pet services',focus:'Keep service options, booking times, visit notes, travel costs, and repeat requests organized',metrics:['Service options','Upcoming bookings','Completed visits'],recordTypes:['Service option','Booking request','Scheduled visit','Travel or supply cost','Repeat request'],specialized:true,nav:{'Business Management':'Service Records','Projects & Tasks':'Visits & Follow-ups','Industry Workspace':'Booking Calendar','Money':'Visit Income & Costs','Customers':'Pet Owners'},steps:['List the services you can safely provide, your service area, and the times you can accept bookings.','Confirm the service and schedule with the owner; record practical care instructions without medical details.','After the visit, record the payment and costs and note whether the owner asked for another booking.'],fields:[['recordTitle','Service, booking, or visit'],['recordTypeLabel','Record type','select','Service option,Booking request,Scheduled visit,Travel or supply cost,Repeat request'],['service','Service requested'],['petType','Pet type'],['ownerName','Owner name'],['serviceArea','Service area'],['price','Quoted or paid price (USD)','number'],['travelCost','Travel cost (USD)','number'],['status','Status','select','Inquiry,Confirmed,Scheduled,In progress,Completed,Paid,Follow-up,Cancelled'],['dueDate','Visit or follow-up date','date'],['notes','Routine instructions and next step; leave out medical details','textarea']]},
 {key:'freelance_services',label:'Freelance Services Business',category:'Startup & Small Business',audience:'independent designers, writers, developers, and consultants managing their first client work',focus:'Turn a service into a clear scope, quote work consistently, and follow projects through payment',metrics:['Service offers','Open proposals','Active projects'],recordTypes:['Service offer','Client lead','Proposal','Client project','Invoice follow-up'],specialized:true,nav:{'Business Management':'Service Agreements','Projects & Tasks':'Client Projects','Industry Workspace':'Project Pipeline','Money':'Quotes & Payments','Customers':'Clients & Leads'},steps:['Write what the service includes, how long it takes, and what is outside the scope.','For each lead, record the problem, proposal amount, decision date, and next follow-up.','Track delivery time and costs. After the project, compare the final hours with the quote and adjust future pricing.'],fields:[['recordTitle','Service, proposal, or project'],['recordTypeLabel','Record type','select','Service offer,Client lead,Proposal,Client project,Invoice follow-up'],['client','Client or lead'],['service','Service and scope','textarea'],['quotedPrice','Quoted price (USD)','number'],['expectedHours','Estimated hours','number'],['actualHours','Actual hours','number'],['status','Status','select','New lead,Discovery,Proposal sent,Accepted,In progress,Review,Delivered,Invoice sent,Paid,Declined'],['dueDate','Decision, delivery, or follow-up date','date'],['nextStep','Next action'],['notes','Agreements and project notes','textarea']]},
 {key:'repair_refurb_resale',label:'Repair & Refurbishment Resale',category:'Startup & Small Business',audience:'small operators who buy, repair, refurbish, and resell household or consumer goods',focus:'Track intake condition, repair estimates, parts, work time, sale price, and returns for each item',metrics:['Items inspected','Repairs in progress','Items resold'],recordTypes:['Item intake','Inspection','Parts order','Repair job','Resale or return'],specialized:true,nav:{'Business Management':'Item Intake','Projects & Tasks':'Repair Queue','Industry Workspace':'Refurbishment Bench','Money':'Parts & Sales','Customers':'Buyers & Returns'},steps:['Inspect the item and record its condition before buying or accepting repair work.','Estimate parts, time, and likely selling price; decide whether the work is worth doing.','Record the final repair and sale or return, then compare the result with the estimate.'],fields:[['recordTitle','Item or repair job'],['recordTypeLabel','Record type','select','Item intake,Inspection,Parts order,Repair job,Resale or return'],['itemType','Item type'],['condition','Condition at intake','select','Working,Minor issue,Needs repair,Incomplete,Not repairable'],['purchaseCost','Purchase or intake cost (USD)','number'],['partsCost','Parts cost (USD)','number'],['repairHours','Repair time (hours)','number'],['estimatedSalePrice','Estimated sale price (USD)','number'],['finalSalePrice','Final sale price (USD)','number'],['status','Status','select','Received,Inspecting,Estimate ready,Approved,Waiting for parts,Repairing,Ready to list,Sold,Returned,Closed'],['dueDate','Next check or promised date','date'],['notes','Inspection findings and next step','textarea']]},
 {key:'creator_business',label:'Content Creator Business',category:'Startup & Small Business',audience:'independent creators organizing publishing, audience feedback, sponsorships, and income',focus:'Plan a repeatable publishing schedule and keep business opportunities and earnings visible',metrics:['Content pieces','Sponsor leads','Published pieces'],recordTypes:['Content idea','Production task','Published piece','Sponsor lead','Revenue review'],specialized:true,nav:{'Business Management':'Sponsor & Rights Records','Projects & Tasks':'Production Calendar','Industry Workspace':'Creator Desk','Money':'Creator Income & Costs','Customers':'Audience Feedback'},steps:['Choose a topic and a realistic publishing rhythm you can keep.','Track each piece from idea to publishing, and record what your audience responds to.','Keep sponsor agreements, platform income, and direct costs in Money; review what is worth repeating.'],fields:[['recordTitle','Content, campaign, or business task'],['recordTypeLabel','Record type','select','Content idea,Production task,Published piece,Sponsor lead,Revenue review'],['channel','Channel or platform'],['format','Format','select','Video,Newsletter,Podcast,Article,Live event,Other'],['audience','Intended audience'],['sponsor','Sponsor or partner'],['expectedIncome','Expected income (USD)','number'],['actualIncome','Actual income (USD)','number'],['status','Status','select','Idea,Planned,In production,Ready,Published,Pitch sent,Confirmed,Reviewed'],['dueDate','Publish or follow-up date','date'],['nextStep','Next step'],['notes','Audience response and rights notes','textarea']]}
];
WORKSPACE_BLUEPRINTS.push(...FOUNDER_WORKSPACES);

for (const w of WORKSPACE_BLUEPRINTS) {
 const specialized = w.specialized;
 const nav = specialized ? {
  'Business Management': w.recordTypes[0]+' Register',
  'Projects & Tasks': w.recordTypes[1] ? w.recordTypes[1]+' & Work' : 'Work Register',
  'Industry Workspace': w.label+' Operations',
  'Money': 'Budget & Procurement',
  'Analytics': w.label+' Reports',
  'Customers': 'People & Partners',
  'Appointments': 'Schedules & Events',
  'Team & Access': 'Staff & Roles',
  'Business Tools': 'Administrative Tools'
 } : {
  'Industry Workspace': w.label+' Operations',
  'Customers': 'Customers & Partners',
  'Appointments': 'Schedules & Meetings'
 };
 const statusOptions = specialized ? 'Proposed,Planned,Assigned,In progress,Awaiting review,Needs attention,Completed,Archived' : 'Idea,Planned,Open,In progress,Awaiting approval,On hold,Completed,Cancelled,Archived';
  const fields = Array.isArray(w.fields) ? w.fields : [
  ['recordTitle',w.recordTypes[0]+' / record name'],
  ['recordTypeLabel','Record type','select',w.recordTypes.join(',')],
  ['value',specialized?'Budget / administrative value (USD)':'Amount / estimated value (USD)','number'],
  ['status','Status','select',statusOptions],
  ['dueDate','Target / review date','date'],
  ['owner','Responsible person / team'],
  ['reference','Reference / record ID'],
  ['location','Location / department'],
  ['notes','Details, context, and next steps','textarea']
 ];
  JOB_PROFILES[w.key] = {label:w.label,type:specialized?'specialized':'standard',category:w.category,audience:w.audience||'',focus:w.focus,metrics:w.metrics,recordTypes:w.recordTypes,nav:{...nav,...(w.nav||{})},fields,steps:w.steps||[]};
}
const WORKSPACE_TYPE_COUNT = Object.keys(JOB_PROFILES).length;
if (WORKSPACE_TYPE_COUNT !== 173) console.error('BusinessOS workspace catalog count mismatch:',WORKSPACE_TYPE_COUNT);
function workspaceOptionsMarkup(selected='') {
 const groups={};
 for (const [key,p] of Object.entries(JOB_PROFILES)) (groups[p.category||'Business & General'] ||= []).push([key,p.label,p.type]);
 return Object.entries(groups).sort((a,b)=>a[0].localeCompare(b[0])).map(([group,opts])=>`<optgroup label="${escapeHtml(group)}">${opts.sort((a,b)=>a[1].localeCompare(b[1])).map(([key,label,type])=>`<option value="${escapeHtml(key)}" ${key===selected?'selected':''}>${escapeHtml(label)}${type==='specialized'?' · Specialized':''}</option>`).join('')}</optgroup>`).join('');
}
function populateWorkspaceSelectors(){
 const setup=document.getElementById('setup-job');
  if(setup){setup.innerHTML=workspaceOptionsMarkup('startup_launchpad');setup.value='startup_launchpad';}
}
populateWorkspaceSelectors();

const jobProfile = () => JOB_PROFILES[state.business?.job_type] || JOB_PROFILES.private;
const industry = () => { const p=jobProfile(); return {label:p.label,focus:p.focus,metrics:p.metrics,fields:p.fields}; };

const kinds = {
  'Business Management': {kind:'legal', title:'Legal & Business Records', fields:[['name','Record name'],['category','Category'],['reference','Reference / ID'],['status','Status'],['expiry','Expiry date','date'],['notes','Notes','textarea']]},
  'Projects & Tasks': {kind:'task', title:'Projects & Tasks', fields:[['title','Title'],['type','Type','select','Task,Project'],['status','Status','select','Not started,In progress,Blocked,Completed'],['priority','Priority','select','Low,Medium,High'],['due_date','Due date','date'],['owner','Assigned to'],['notes','Notes','textarea']]},
  'Customers': {kind:'customer', title:'Customers', fields:[['name','Name'],['organization','Organization'],['email','Email','email'],['phone','Phone'],['relationship','Relationship','select','Lead,Active,Inactive,Partner'],['notes','Notes','textarea']]},
  'Appointments': {kind:'appointment', title:'Appointments', fields:[['title','Appointment title'],['date','Date','date'],['time','Time','time'],['contact','Customer / contact'],['status','Status','select','Scheduled,Confirmed,Completed,Cancelled'],['notes','Notes','textarea']]},
  'Money': {kind:'finance', title:'Money transactions', fields:[['title','Transaction name'],['direction','Type','select','Income,Expense'],['amount','Amount (USD)','number'],['category','Category'],['date','Date','date'],['status','Status','select','Cleared,Pending'],['contact','Customer / supplier'],['notes','Notes','textarea']]}
};
kinds['Offer Catalog']={kind:'offer',storageKind:'task',title:'Product / service forecast',fields:[['title','Product or service name'],['price','Selling price (USD)','number'],['unitCost','Cost per sale (USD)','number'],['expectedBuyers','Estimated buyers this period','number'],['period','Forecast period','select','Monthly,Quarterly,Yearly'],['notes','Notes','textarea']]};
kinds['Industry Workspace']={kind:'industry',storageKind:'task',title:'Industry-specific record',fields:[]};

function toast(message){$('toast').textContent=message;$('toast').classList.remove('hidden');setTimeout(()=>$('toast').classList.add('hidden'),3200)}
function escapeHtml(value=''){return String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function role(){return state.membership?.role||'Viewer'}
function canEdit(){return ['Owner','Administrator','Employee'].includes(role())}
function canAdmin(){return ['Owner','Administrator'].includes(role())}
function setMessage(id,message){$(id).textContent=message}
function signupSequence(){return [1,3,4]}
function setSignupStep(step){
 const sequence=signupSequence();
 
 if(!sequence.includes(step))return;
 signupFlow.step=step;
 const labels={1:'Date of birth',3:'Account details',4:'Account agreement'};
 const index=sequence.indexOf(step);
 $('signup-step-label').textContent=`Step ${index+1} of ${sequence.length} — ${labels[step]}`;
 $('signup-progress').innerHTML=sequence.map((n,i)=>`<span class="signup-progress-step ${n===step?'active':i<index?'complete':''}" aria-current="${n===step?'step':'false'}"><b>${i+1}</b><span>${labels[n]}</span></span>`).join('');
 document.querySelectorAll('[data-signup-stage]').forEach(el=>el.classList.toggle('hidden',Number(el.dataset.signupStage)!==step));
 $('signup-back').classList.toggle('hidden',step===1);
 $('auth-submit').classList.toggle('hidden',step!==4);
 $('auth-submit').disabled=step===4&&!$('contract-accept').checked;
 $('auth-description').textContent='You must be at least 18 to create an account.';

}
function resetSignupFlow(){
 signupFlow={step:1,age:null};
 ['auth-age','auth-name','auth-email','auth-password'].forEach(id=>{const el=$(id);if(el)el.value=''});
 $('contract-accept').checked=false;


 setSignupStep(1);
 updateAgeGate();
}
function updateAgeGate(){
  const input=$('auth-age');if(!input)return;const dob=input.value?new Date(input.value+'T00:00:00'):null;const now=new Date();let age=NaN;
  if(dob&&!Number.isNaN(dob.getTime())){age=now.getFullYear()-dob.getFullYear();if(now.getMonth()<dob.getMonth()||(now.getMonth()===dob.getMonth()&&now.getDate()<dob.getDate()))age--}
  const eligible=Number.isInteger(age)&&age>=18&&input.validity.valid;signupFlow.age=eligible?age:null;$('signup-age-next').disabled=!eligible;$('age-gate-message').textContent=eligible?'You can continue.':'You must be at least 18 years old to create an account.';$('age-gate-message').classList.remove('hidden');if(signupFlow.step===1)setSignupStep(1);
 }
function setAuthMode(signup){
 const form=$('auth-form');
 if(!form){console.error('BusinessOS auth form is missing from the page.');return}
 form.dataset.mode=signup?'signup':'login';
 $('auth-title').textContent=signup?'Create your Main Account':'Welcome to BusinessOS';
 $('auth-description').textContent=signup?'Enter your date of birth. You must be 18 or older.':'Sign in to access your business workspace from your devices.';
 $('auth-toggle').textContent=signup?'I already have an account':'Create a Main Account';
 $('signup-wizard').classList.toggle('hidden',!signup);
 $('login-panel').classList.toggle('hidden',signup);
 $('auth-message').textContent='';
 if(signup)resetSignupFlow();
}
function showView(name){for(const id of ['intro-view','auth-view','setup-view','app-view'])$(id).classList.add('hidden');$(name).classList.remove('hidden')}
function validConfig(){try{const u=new URL(SUPABASE_URL);return u.protocol==='https:'&&!u.hostname.includes('YOUR-PROJECT')&&!!SUPABASE_ANON_KEY&&!SUPABASE_ANON_KEY.includes('YOUR_SUPABASE')&&!SUPABASE_ANON_KEY.startsWith('sb_secret_')}catch{return false}}

// Offline edition: browser-local data store used when Supabase is not configured or unreachable.
// Data is saved after every change and can be exported from Settings. It does not sync across devices.
const OFFLINE_KEY='businessos_3_offline_store_v1';
function freshOfflineStore(){return {users:[],sessionUserId:null,organizations:[],businesses:[],memberships:[],records:[],surveys:[],survey_responses:[]}}
function readOfflineStore(){
 const base=freshOfflineStore();
 try{
  const parsed=JSON.parse(localStorage.getItem(OFFLINE_KEY)||'{}');
  if(!parsed||typeof parsed!=='object'||Array.isArray(parsed))return base;
  for(const key of ['users','organizations','businesses','memberships','records','surveys','survey_responses']){
   const value=parsed[key];
   base[key]=Array.isArray(value)?value.filter(row=>row&&typeof row==='object'&&!Array.isArray(row)):[];
  }
  base.sessionUserId=typeof parsed.sessionUserId==='string'?parsed.sessionUserId:null;
  if(base.sessionUserId&&!base.users.some(user=>user.id===base.sessionUserId))base.sessionUserId=null;
  return base;
 }catch(error){console.error('Offline data is malformed. Preserving the original value before resetting this browser store:',error);try{const raw=localStorage.getItem(OFFLINE_KEY);if(raw!==null){localStorage.setItem(OFFLINE_KEY+'_corrupt_'+Date.now(),raw);localStorage.removeItem(OFFLINE_KEY)}}catch(preserveError){console.error('Could not preserve or clear malformed offline data:',preserveError)}return base}
}
let offlineStore=readOfflineStore();
function persistOfflineStore(){
 try{
  localStorage.setItem(OFFLINE_KEY,JSON.stringify(offlineStore));
  try{localStorage.setItem(OFFLINE_KEY+'_backup_at',new Date().toISOString())}catch(timestampError){console.warn('Offline backup timestamp could not be updated:',timestampError)}
  offlineStorageWarningShown=false;
  if(state.mode==='offline'&&$('sync-state'))$('sync-state').textContent='Saved on this device';
  return true;
 }catch(error){
  console.warn('Offline data could not be saved:',error);
  if(state.mode==='offline'&&$('sync-state'))$('sync-state').textContent='Not saved — browser storage issue';
  if(!offlineStorageWarningShown){offlineStorageWarningShown=true;toast('BusinessOS could not save changes on this device. Free up browser storage and download a backup.');}
  return false;
 }
}
function makeId(){return (globalThis.crypto?.randomUUID?.()||('local-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2)))}
// Local offline passwords require Web Crypto; do not fall back to a fast unsalted digest.
async function passwordDigest(password,salt){if(!globalThis.crypto?.subtle)throw new Error('Offline sign-in requires Web Crypto. Open BusinessOS in a secure browser context.');const bytes=new TextEncoder().encode(String(salt)+'|'+String(password));const hash=await globalThis.crypto.subtle.digest('SHA-256',bytes);return [...new Uint8Array(hash)].map(x=>x.toString(16).padStart(2,'0')).join('')}
const offlineListeners=[];
function makeOfflineAdapter(){
 const auth={
  onAuthStateChange(fn){offlineListeners.push(fn);return {data:{subscription:{unsubscribe(){const i=offlineListeners.indexOf(fn);if(i>=0)offlineListeners.splice(i,1)}}}}},
  async getSession(){const user=offlineStore.users.find(u=>u.id===offlineStore.sessionUserId)||null;return {data:{session:user?{user:{id:user.id,email:user.email,user_metadata:user.user_metadata||{display_name:user.display_name}}}:null},error:null}},
  async signUp({email,password,options={}}){email=String(email||'').trim().toLowerCase();if(offlineStore.users.some(u=>u.email===email))return {data:{user:null,session:null},error:{message:'An offline account with this email already exists.'}};const previousSession=offlineStore.sessionUserId,salt=makeId();const user={id:makeId(),email,password_salt:salt,password_hash:await passwordDigest(password,salt),display_name:options.data?.display_name||'Workspace owner',age_band:options.data?.age_band||null,user_metadata:{...(options.data||{})}};offlineStore.users.push(user);offlineStore.sessionUserId=user.id;if(!persistOfflineStore()){offlineStore.users=offlineStore.users.filter(x=>x.id!==user.id);offlineStore.sessionUserId=previousSession;return {data:{user:null,session:null},error:{message:'The account could not be saved on this device. Check browser storage and try again.'}}}const session={user:{id:user.id,email,user_metadata:user.user_metadata}};offlineListeners.forEach(fn=>fn('SIGNED_IN',session));return {data:{user:session.user,session},error:null}},
  async signInWithPassword({email,password}){email=String(email||'').trim().toLowerCase();const user=offlineStore.users.find(u=>u.email===email);if(!user||user.password_hash!==await passwordDigest(password,user.password_salt||''))return {data:{user:null,session:null},error:{message:'Incorrect email or password for this browser’s offline account.'}};const previousSession=offlineStore.sessionUserId;offlineStore.sessionUserId=user.id;if(!persistOfflineStore()){offlineStore.sessionUserId=previousSession;return {data:{user:null,session:null},error:{message:'Your sign-in could not be saved on this device. Check browser storage and try again.'}}}const session={user:{id:user.id,email,user_metadata:{display_name:user.display_name}}};offlineListeners.forEach(fn=>fn('SIGNED_IN',session));return {data:{user:session.user,session},error:null}},
  async signOut(){const previousSession=offlineStore.sessionUserId;offlineStore.sessionUserId=null;if(!persistOfflineStore()){offlineStore.sessionUserId=previousSession;return {error:{message:'Sign-out could not be saved on this device. Check browser storage and try again.'}}}offlineListeners.forEach(fn=>fn('SIGNED_OUT',null));return {error:null}}
 };
 class Query{
  constructor(table){this.table=table;this.action='select';this.filters=[];this.sort=null;this.payload=null;this.wantSingle=false;this.allowZero=false;this.maxRows=null;this.returnRows=false}
  select(){this.returnRows=true;return this} eq(k,v){this.filters.push(x=>x[k]===v);return this} in(k,vals){const set=Array.isArray(vals)?vals:[];this.filters.push(x=>set.includes(x[k]));return this} order(k,opt={}){this.sort=[k,opt.ascending!==false];return this} limit(n){const value=Number(n);this.maxRows=Number.isFinite(value)?Math.max(0,Math.floor(value)):0;return this} insert(v){this.action='insert';this.payload=v;return this} update(v){this.action='update';this.payload=v;return this} delete(){this.action='delete';return this} single(){this.wantSingle=true;this.allowZero=false;return this.execute()} maybeSingle(){this.wantSingle=true;this.allowZero=true;return this.execute()}
  async execute(){let rows=offlineStore[this.table];if(!Array.isArray(rows))return {data:null,error:{message:'Unknown offline table: '+this.table}};const isMutation=this.action!=='select',before=isMutation?JSON.parse(JSON.stringify(rows)):null;let matches=rows.filter(r=>this.filters.every(f=>f(r))),data=null;
   if(this.action==='select'){data=matches.slice();if(this.sort){const [k,asc]=this.sort;data.sort((a,b)=>{const av=a[k],bv=b[k];const cmp=typeof av==='number'&&typeof bv==='number'?av-bv:String(av??'').localeCompare(String(bv??''),undefined,{numeric:true,sensitivity:'base'});return cmp*(asc?1:-1)})}if(this.maxRows!==null)data=data.slice(0,this.maxRows)}
   if(this.action==='insert'){const vals=(Array.isArray(this.payload)?this.payload:[this.payload]).filter(v=>v&&typeof v==='object'&&!Array.isArray(v)).map(v=>({id:v.id||makeId(),created_at:v.created_at||new Date().toISOString(),...v}));rows.push(...vals);data=vals}
   if(this.action==='update'){data=matches.map(r=>Object.assign(r,this.payload||{}))}
   if(this.action==='delete'){data=matches.slice();offlineStore[this.table]=rows.filter(r=>!matches.includes(r))}
   if(isMutation&&!persistOfflineStore()){offlineStore[this.table]=before;return {data:null,error:{message:'The change could not be saved in browser storage. No saved change was made.'}}}
   if(this.wantSingle){if(!data?.length)return this.allowZero?{data:null,error:null}:{data:null,error:{message:'No matching row found.'}};if(data.length!==1)return {data:null,error:{message:'Expected exactly one row, but the query matched multiple rows.'}};return {data:data[0],error:null}}
   return {data:isMutation&&!this.returnRows?null:data,error:null};
  }
  then(resolve,reject){return this.execute().then(resolve,reject)}
 }
 return {auth,from(table){return new Query(table)},async rpc(name,args={}){
  if(name==='create_businessos_workspace'){const user=offlineStore.users.find(u=>u.id===offlineStore.sessionUserId);if(!user)return {data:null,error:{message:'Sign in first.'}};const org={id:makeId(),name:args.p_org_name,created_at:new Date().toISOString()};const biz={id:makeId(),organization_id:org.id,name:args.p_business_name,industry:'other',job_type:($('setup-job')?.value||'private'),created_at:new Date().toISOString()};const member={id:makeId(),organization_id:org.id,user_id:user.id,display_name:args.p_display_name||user.display_name,role:'Owner',created_at:new Date().toISOString()};offlineStore.organizations.push(org);offlineStore.businesses.push(biz);offlineStore.memberships.push(member);if(!persistOfflineStore()){offlineStore.organizations=offlineStore.organizations.filter(x=>x.id!==org.id);offlineStore.businesses=offlineStore.businesses.filter(x=>x.id!==biz.id);offlineStore.memberships=offlineStore.memberships.filter(x=>x.id!==member.id);return {data:null,error:{message:"Workspace was not created because browser storage could not save it. Try again after freeing storage."}}}return {data:org,error:null}}
  if(name==='get_public_survey'){const survey=offlineStore.surveys.find(s=>s.public_token===args.p_token&&s.status==='open');return {data:survey?{title:survey.title,description:survey.description||'',questions:survey.questions||[]}:null,error:null}}
  if(name==='submit_public_survey'){const survey=offlineStore.surveys.find(s=>s.public_token===args.p_token&&s.status==='open');if(!survey)return {data:null,error:{message:'Survey not found or closed.'}};const response={id:makeId(),survey_id:survey.id,answers:args.p_answers,source:'public',submitted_at:new Date().toISOString()};offlineStore.survey_responses.push(response);if(!persistOfflineStore()){offlineStore.survey_responses=offlineStore.survey_responses.filter(x=>x.id!==response.id);return {data:null,error:{message:'Your response was not saved. Check browser storage and submit again.'}}}return {data:true,error:null}}
  return {data:null,error:{message:'This action is unavailable in offline mode.'}}
 }};
}
function setMode(mode,detail=''){state.mode=mode;const banner=$('mode-warning');if(mode==='offline'){banner.classList.remove('hidden');banner.innerHTML='<strong>Offline mode — this browser only</strong>BusinessOS is running without Supabase. Your changes are saved on this device and an automatic local backup is maintained. They are not shared with other devices or users. Download a backup in Settings regularly. '+escapeHtml(detail)}else{banner.classList.add('hidden');banner.textContent=''}$('sync-state').textContent=mode==='offline'?'Saved on this device':'Connected to cloud'}
function downloadOfflineBackup(){const saved=persistOfflineStore();downloadJson('businessos-offline-backup.json',{format:'BusinessOS offline backup',version:1,exported_at:new Date().toISOString(),store:offlineStore});toast(saved?'Offline backup downloaded.':'Backup exported, but automatic browser saving is still failing. Keep this downloaded copy safe.')}
async function cacheCurrentWorkspace(){
 if(state.mode!=='online'||!state.user||!state.organization)return;
 const u=state.user;let cachedUser=offlineStore.users.find(x=>x.id===u.id);
 if(!cachedUser){cachedUser={id:u.id,email:u.email,password_hash:null,password_salt:null,display_name:u.user_metadata?.display_name||u.email,online_cached:true};offlineStore.users.push(cachedUser)}
 offlineStore.sessionUserId=u.id;
 const org=state.organization;offlineStore.organizations=[...offlineStore.organizations.filter(x=>x.id!==org.id),org];
 offlineStore.businesses=[...offlineStore.businesses.filter(x=>x.organization_id!==org.id),...state.businesses];
 offlineStore.memberships=[...offlineStore.memberships.filter(x=>x.organization_id!==org.id),...(state.membership?[state.membership]:[]),...(state.memberships||[])];
 const currentBusinessId=state.business.id;
 offlineStore.records=[...offlineStore.records.filter(x=>x.business_id!==currentBusinessId),...state.records];
 const oldSurveyIds=offlineStore.surveys.filter(x=>x.business_id===currentBusinessId).map(x=>x.id);
 offlineStore.surveys=[...offlineStore.surveys.filter(x=>x.business_id!==currentBusinessId),...state.surveys];
 if(oldSurveyIds.length||state.surveys.length){const ids=[...new Set([...oldSurveyIds,...state.surveys.map(x=>x.id)])];try{const {data,error}=await state.supabase.from('survey_responses').select('*').in('survey_id',ids);if(!error){offlineStore.survey_responses=[...offlineStore.survey_responses.filter(x=>!ids.includes(x.survey_id)),...(data||[])]}}catch{}}
 persistOfflineStore();
}

async function init(){
  const token=new URLSearchParams(location.search).get('survey')||location.hash.match(/^#survey=(.+)$/)?.[1];
  if(validConfig() && navigator.onLine){
    try{
      const ping=await fetch(SUPABASE_URL+'/auth/v1/health',{headers:{apikey:SUPABASE_ANON_KEY},cache:'no-store'});if(!ping.ok)throw new Error(`Supabase health check failed (HTTP ${ping.status}).`);
      const {createClient}=await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm');
      state.supabase=createClient(SUPABASE_URL,SUPABASE_ANON_KEY,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});
      const {data:{session},error}=await state.supabase.auth.getSession();if(error)throw error;
      state.mode='online';setMode('online');
      if(token){await renderPublicSurvey(token);return}
      state.supabase.auth.onAuthStateChange((event,session)=>{
       if(event==='INITIAL_SESSION')return;
       if(event==='TOKEN_REFRESHED'){if(session?.user)state.user=session.user;return}
       if(event==='SIGNED_OUT'){
        state.user=null;state.membership=null;state.memberships=[];state.organization=null;state.businesses=[];state.business=null;state.records=[];state.surveys=[];
        showView('auth-view');setAuthMode(false);return;
       }
       if(event==='SIGNED_IN'&&session?.user){state.user=session.user;if(!authFormSubmitting)loadWorkspace().catch(showError)}
      });
      if(session){state.user=session.user;await loadWorkspace()}else{showView('intro-view');setAuthMode(false)}
      return;
    }catch(err){console.warn('Supabase unavailable; starting offline:',err)}
  }
  state.supabase=makeOfflineAdapter();setMode('offline',validConfig()?'Supabase could not be reached or this device is offline. Reload to retry cloud access. Local changes stay in this browser and do not sync.':'Supabase has not been configured yet.');
  if(token){await renderPublicSurvey(token);return}
  const {data:{session}}=await state.supabase.auth.getSession();
  if(session){state.user=session.user;await loadWorkspace()}else{showView('intro-view');setAuthMode(false);$('auth-description').textContent='Create an offline account or sign in to this browser. Offline accounts do not work on other devices.';}
}

window.addEventListener('offline',async()=>{if(state.mode==='online'){await cacheCurrentWorkspace();state.supabase=makeOfflineAdapter();setMode('offline','The connection was lost. BusinessOS switched to the most recently cached workspace. Reconnect and refresh to return to cloud mode.');if(state.user){try{await loadWorkspace()}catch(err){showError(err)}}}});
window.addEventListener('online',()=>{if(state.mode==='online'){ $('sync-state').textContent='Internet restored — refresh to reconnect';}});

document.querySelectorAll('[data-open-auth]').forEach(button=>button.addEventListener('click',()=>{showView('auth-view');setAuthMode(button.dataset.openAuth==='signup')}));
document.querySelectorAll('[data-scroll-benefits]').forEach(button=>button.addEventListener('click',()=>document.getElementById('intro-benefits').scrollIntoView({behavior:'smooth',block:'start'})));
$('auth-toggle').addEventListener('click',()=>setAuthMode($('auth-form').dataset.mode!=='signup'));

$('auth-age')?.addEventListener('change',updateAgeGate);
$('signup-age-next').addEventListener('click',()=>{
 const ageInput=$('auth-age');
 if(!ageInput.checkValidity()){ageInput.reportValidity();return}
 updateAgeGate();if(!signupFlow.age)return;setSignupStep(3);
});
$('signup-back').addEventListener('click',()=>{
 if(signupFlow.step===4){setSignupStep(3);return}
 if(signupFlow.step===3){setSignupStep(1);return}

});
$('signup-details-next').addEventListener('click',()=>{
 const fields=[$('auth-name'),$('auth-email'),$('auth-password')];
 for(const field of fields){if(!field.checkValidity()){field.reportValidity();return}}

 $('contract-accept').checked=false;setSignupStep(4);setMessage('auth-message','Read the agreement below. You must accept it before creating the account.');
});
$('contract-accept').addEventListener('change',()=>{$('auth-submit').disabled=!$('contract-accept').checked});
$('auth-form').addEventListener('submit',async e=>{
 e.preventDefault();
 const signup=$('auth-form').dataset.mode==='signup';
 if(!state.supabase){toast('Configure Supabase first.');return}
 const email=signup?$('auth-email').value.trim().toLowerCase():$('login-email').value.trim().toLowerCase();
 const password=signup?$('auth-password').value:$('login-password').value;
 if(signup){
  if(signupFlow.step!==4){setMessage('auth-message','Complete the registration steps in order.');return}
  updateAgeGate();
  if(!signupFlow.age){setSignupStep(1);return}
  for(const field of [$('auth-name'),$('auth-email'),$('auth-password')]){if(!field.checkValidity()){field.reportValidity();setSignupStep(3);return}}
  if(!$('contract-accept').checked){setMessage('auth-message','You must read and accept the BusinessOS Account Agreement before creating an account.');return}

 }else{
  for(const field of [$('login-email'),$('login-password')]){if(!field.checkValidity()){field.reportValidity();return}}
 }
 const submitButton=signup?$('auth-submit'):$('login-submit');submitButton.disabled=true;authFormSubmitting=true;setMessage('auth-message','');
 try{
  if(signup){
   const displayName=$('auth-name').value.trim()||'Workspace owner';
   const acceptedAt=new Date().toISOString();

   const {data,error}=await state.supabase.auth.signUp({email,password,options:{data:{display_name:displayName,age_band:'18_or_older',agreement_version:ACCOUNT_AGREEMENT_VERSION,agreement_accepted_at:acceptedAt,agreement_accepted:true}}});
   if(error)throw error;
   if(state.mode==='offline'){
    state.user=data.user;setMessage('auth-message','Offline account created on this browser only. It is not a cloud account and cannot sync across devices.');
    await loadWorkspace();return;
   }
   if(data.session&&data.user){state.user=data.user;setMessage('auth-message','Account created. Your email has been verified.');await loadWorkspace();}
   else{setAuthMode(false);setMessage('auth-message','Account created. Check your email for the verification link before signing in.');}
   return;
  }
  const {data,error}=await state.supabase.auth.signInWithPassword({email,password});
  if(error)throw error;
  state.user=data.user;
  if(state.user.app_metadata?.parent_approval_required===true&&state.user.app_metadata?.parent_approved!==true){await state.supabase.auth.signOut();state.user=null;setMessage('auth-message','This Main Account is still waiting for parent approval.');return}
  await loadWorkspace();
 }catch(err){setMessage('auth-message',String(err?.message||'Account creation or sign-in failed.'))}
 finally{authFormSubmitting=false;submitButton.disabled=signup?!$('contract-accept').checked:false;}
});
$('setup-form').addEventListener('submit',async e=>{e.preventDefault();setMessage('setup-message','Creating workspace…');try{const {data,error}=await state.supabase.rpc('create_businessos_workspace',{p_org_name:$('setup-company').value.trim(),p_business_name:$('setup-business').value.trim(),p_display_name:state.user.user_metadata?.display_name||'Owner',p_industry:'other'});if(error)throw error;if(state.mode==='online'&&data?.business_id){const {error:profileError}=await state.supabase.from('businesses').update({job_type:$('setup-job').value}).eq('id',data.business_id);if(profileError)throw profileError;}await loadWorkspace()}catch(err){setMessage('setup-message',err.message)}});
$('signout-button').addEventListener('click',async()=>{const {error}=await state.supabase.auth.signOut();if(error){toast(error.message||'Sign-out could not be completed.');return}state.user=null;state.membership=null;state.memberships=[];state.organization=null;state.businesses=[];state.business=null;state.records=[];state.surveys=[];state.teamMessages=[];state.teamMessagesError=null;state.teamMessagesLoading=false;state.aiConversation=[];offlineStore.sessionUserId=null;persistOfflineStore();showView('auth-view');setAuthMode(false)});
$('refresh-button').addEventListener('click',()=>loadPageData().then(renderPage).catch(showError));
$('business-picker').addEventListener('change',()=>{const selected=state.businesses.find(b=>b.id===$('business-picker').value);if(!selected){$('business-picker').value=state.business?.id||'';toast('Choose a business from the available list.');return}state.business=selected;state.records=[];state.surveys=[];state.aiConversation=[];$('page-content').innerHTML='<div class="notice">Loading this business…</div>';loadPageData().then(renderPage).catch(err=>{renderPage();showError(err)})});
 $('main-nav').addEventListener('click',e=>{const b=e.target.closest('[data-page]');if(b)navigatePage(b.dataset.page)});
$('dialog-close').onclick=$('dialog-cancel').onclick=()=> $('record-dialog').close();
$('record-form').addEventListener('submit',saveDialog);

function applyJobProfile(){
 const p=jobProfile();
  document.querySelectorAll('#main-nav [data-page]').forEach(b=>{const base=b.dataset.baseLabel||b.textContent.trim();b.dataset.baseLabel=base;const icon=b.querySelector("svg");b.textContent=p.nav[b.dataset.page]||p.nav[base]||base;if(icon)b.prepend(icon)});
 const pageMap={'Business Management':'Business Management','Projects & Tasks':'Projects & Tasks','Industry Workspace':p.nav['Industry Workspace']||'Operations','Money':'Revenue & Profit','Analytics':'Analytics','Customers':p.nav.Customers||'Customers','Appointments':p.nav.Appointments||'Appointments','Surveys':'Surveys','Team & Access':'Team & Access','Team Messages':'Team Messages','Settings':'Settings','Overview':'Overview'};
 document.querySelectorAll('#main-nav [data-page]').forEach(b=>{b.title=b.textContent.trim();const words=b.textContent.trim().split(/\s+|&/).filter(Boolean);b.dataset.short=words.map(w=>w[0]).join('').slice(0,2).toUpperCase()});
 $('page-eyebrow').textContent=p.label.toUpperCase();
}
async function loadWorkspace(){
  showView('app-view');$('sync-state').textContent='Syncing…';
  const {data:members,error}=await state.supabase.from('memberships').select('id,organization_id,user_id,display_name,role,created_at').eq('user_id',state.user.id);
  if(error)throw error;
  const nextMembership=members?.[0]||null;
  if(state.membership?.user_id!==state.user.id||state.membership?.organization_id!==nextMembership?.organization_id){state.membership=null;state.memberships=[];state.organization=null;state.businesses=[];state.business=null;state.records=[];state.surveys=[];state.teamMessages=[];state.teamMessagesError=null;state.teamMessagesLoading=false;}
  if(!nextMembership){state.membership=null;state.memberships=[];state.organization=null;state.businesses=[];state.business=null;state.records=[];state.surveys=[];state.teamMessages=[];state.teamMessagesError=null;state.teamMessagesLoading=false;$('business-picker').innerHTML='';showView('setup-view');return}
  state.membership=nextMembership;
  const [{data:org,error:orgErr},{data:businesses,error:bizErr}]=await Promise.all([
    state.supabase.from('organizations').select('*').eq('id',state.membership.organization_id).single(),
    state.supabase.from('businesses').select('*').eq('organization_id',state.membership.organization_id).order('created_at')
  ]);
  if(orgErr)throw orgErr;if(bizErr)throw bizErr;state.organization=org;state.businesses=businesses||[];state.business=state.businesses[0]||null;if(state.business&&!state.business.industry)state.business.industry='other';if(state.business&&!state.business.job_type)state.business.job_type='private';applyJobProfile();
  $('workspace-name').textContent=org.name;$('user-label').textContent=state.membership.display_name||state.user.email;$('role-label').textContent=role();
  $('business-picker').innerHTML=state.businesses.map(b=>`<option value="${b.id}">${escapeHtml(b.name)}</option>`).join('');
  if(!state.business){state.records=[];state.surveys=[];$('page-content').innerHTML='<div class="notice">This workspace has no business page yet. Ask an Owner or Administrator to create one in Business Management.</div>';return}
  readPath();await loadPageData();renderPage();$('sync-state').textContent=state.mode==='offline'?'Saved on this device':'Cloud synced';
}
async function loadPageData(){if(!state.business)return;const org=state.organization.id,biz=state.business.id;
  const [{data:records,error:rErr},{data:surveys,error:sErr}]=await Promise.all([
    state.supabase.from('records').select('*').eq('organization_id',org).eq('business_id',biz).order('created_at',{ascending:false}),
    state.supabase.from('surveys').select('*').eq('organization_id',org).eq('business_id',biz).order('created_at',{ascending:false})
  ]);
  if(org!==state.organization?.id||biz!==state.business?.id)return;
  if(rErr)throw rErr;if(sErr)throw sErr;state.records=records||[];state.surveys=surveys||[];
  if(state.page==='Team & Access'||state.page==='Team Messages'){const {data,error}=await state.supabase.from('memberships').select('*').eq('organization_id',org).order('created_at');if(error)throw error;state.memberships=data||[]}
  if(state.page==='Team Messages')await loadTeamMessages();
  if(state.mode==='online')await cacheCurrentWorkspace();
}
function showError(err){console.error(err);$('sync-state').textContent='Sync issue';toast(err.message||'Something went wrong. Check the Supabase setup and access policies.')}

// Hiring Simulator: fictional candidates and local-only gameplay. No real hiring records are accessed.
const HIRING_ROLES = {
 "Project Manager": {
  competencies:["Planning","Communication","Problem solving"],
  candidates:[
   {name:"Maya Chen",experience:"4 years coordinating cross-functional projects",education:"Project Management certificate",skills:["Clear schedules","Risk tracking","Team coordination"],scores:[4,5,4],interviewScores:[5,4,5],answers:["I map dependencies, agree on milestones with the team, and review progress weekly. I flag changes early.","I would first confirm the facts, explain the impact, and work with the people involved on a realistic recovery plan.","I would compare urgency, impact, and available capacity, then explain the trade-offs before resetting priorities."],risk:"Has less experience managing very large budgets."},
   {name:"Ethan Brooks",experience:"7 years leading delivery teams",education:"Business degree",skills:["Budget ownership","Vendor coordination","Delivery planning"],scores:[5,3,4],interviewScores:[4,3,4],answers:["I set a delivery target and assign owners to each milestone, then track the schedule against the target.","I would ask the supplier for a firm update and look for an alternate source if the delay threatens delivery.","I would rank work by business impact and move people to the highest-priority deadline."],risk:"Interview answers are brief; explore how he communicates difficult changes."},
   {name:"Sofia Patel",experience:"3 years as a project coordinator",education:"Bachelor's degree in operations",skills:["Documentation","Stakeholder updates","Process improvement"],scores:[4,4,5],interviewScores:[4,5,4],answers:["I make the plan visible, document owners and deadlines, and check that everyone understands the next step.","I would identify what is blocked, contact the responsible people, and keep stakeholders informed while we compare options.","I would review dependencies and ask team leads what can move without creating a bigger problem."],risk:"Has fewer years of direct project leadership."}
  ]
 },
 "Financial Analyst": {
  competencies:["Numerical analysis","Accuracy","Explaining findings"],
  candidates:[
   {name:"Noah Williams",experience:"5 years in budgeting and financial reporting",education:"Finance degree",skills:["Forecasting","Spreadsheet modeling","Variance analysis"],scores:[5,5,3],interviewScores:[5,5,3],answers:["I compare actuals with the forecast, identify the drivers of the variance, and test whether it is temporary or recurring.","I trace the figure to its source, check the calculation, and document any correction before sharing the report.","I would summarize the main drivers, show the assumptions, and explain what decision the numbers support."],risk:"Could make findings easier for non-finance colleagues to understand."},
   {name:"Ava Martinez",experience:"3 years in business analysis",education:"Economics degree",skills:["Data visualization","Research","Clear presentations"],scores:[4,4,5],interviewScores:[4,4,5],answers:["I segment the results, compare them with the right baseline, and check whether the pattern holds across periods.","I would verify the source data and formula, then note any limitations that affect confidence in the result.","I would lead with the conclusion, show the two or three strongest pieces of evidence, and explain the uncertainty."],risk:"Less experience owning a full annual budget."},
   {name:"Liam Johnson",experience:"6 years in accounts and reporting",education:"Accounting diploma",skills:["Reconciliation","Controls","Month-end reporting"],scores:[3,5,4],interviewScores:[4,5,4],answers:["I start by reconciling the figures and checking for timing or classification differences before interpreting the trend.","I compare the entry with source documents, follow the review process, and keep an audit trail of changes.","I would explain what changed, why it changed, and which figures are confirmed versus still being checked."],risk:"Forecasting experience may need further assessment."}
  ]
 },
 "Software Developer": {
  competencies:["Technical problem solving","Code quality","Collaboration"],
  candidates:[
   {name:"Priya Shah",experience:"4 years building web applications",education:"Computer Science degree",skills:["JavaScript","Testing","API integration"],scores:[5,5,4],interviewScores:[5,5,4],answers:["I reproduce the issue, isolate the smallest failing case, and test a fix against the expected behavior.","I prefer small readable functions, useful tests, and reviews that explain why a change is safe.","I would share what I found, ask for context I may be missing, and agree on an interface before implementing."],risk:"Limited experience with very large distributed systems."},
   {name:"Oliver Reed",experience:"7 years in full-stack development",education:"Software Engineering degree",skills:["System design","Databases","Performance"],scores:[5,4,3],interviewScores:[5,4,3],answers:["I check logs and metrics, narrow down where the failure occurs, and compare the behavior with a known-good case.","I focus on maintainable structure, tests for important paths, and monitoring after release.","I would propose a technical direction and explain the trade-offs, then align with the team on the design."],risk:"Could provide more detail about how he incorporates peer feedback."},
   {name:"Amara Okafor",experience:"2 years developing internal tools",education:"Applied Computing degree",skills:["Python","Automation","User-focused design"],scores:[4,4,5],interviewScores:[4,4,5],answers:["I first clarify what the user expected, then reproduce the problem and test a small correction.","I keep the code understandable, document non-obvious choices, and add tests for likely regressions.","I would ask users and teammates for examples, then adjust the solution based on what actually helps them."],risk:"Has less professional experience than the other applicants."}
  ]
 }
};
let hiringGame={role:"Project Manager",stage:"intro",candidate:0,question:0,interviews:{},chosen:null};
function hiringReset(roleName){
 hiringGame={role:roleName,stage:"review",candidate:0,question:0,interviews:{},chosen:null};
 renderHiringSimulator();
}
function hiringInterviewAverage(candidate){
 const answers=hiringGame.interviews[candidate.name]||[];
 return answers.length?answers.reduce((a,b)=>a+b,0)/answers.length:0;
}
function hiringSkillsAverage(candidate){
 return candidate.scores.reduce((a,b)=>a+b,0)/candidate.scores.length;
}
function hiringCandidateScore(candidate){
 const interview=hiringInterviewAverage(candidate);
 const competency=hiringSkillsAverage(candidate);
 return Math.round((competency*.6+interview*.4)*20);
}
function renderHiringSimulator(){
 const g=hiringGame,roleData=HIRING_ROLES[g.role],candidates=roleData.candidates;
 const progress=Object.keys(g.interviews).length;
 const esc=escapeHtml;
 const intro=`<div class="page-heading"><div><h2>Hiring Simulator</h2><p class="muted tiny">A fictional hiring exercise. Review applicants, conduct structured interviews, compare evidence, and choose the strongest match.</p></div><span class="pill">Practice mode</span></div>`;
 if(g.stage==="intro"){
  $('page-content').innerHTML=intro+`<h3>You're the hiring manager.</h3><p>Choose a vacancy. Three fictional applicants will apply. Your job is to decide who best matches the role—not simply who has the longest résumé.</p><div class="hiring-role-picker"><label for="hiring-role">Open position</label><select id="hiring-role">${Object.keys(HIRING_ROLES).map(r=>`<option ${r===g.role?'selected':''}>${esc(r)}</option>`).join('')}</select><button class="button primary" id="hiring-start">Review applicants</button></div><p class="tiny muted">You'll assess role-related skills, evidence, and interview answers using the same criteria for every candidate.</p>`;
  $('hiring-start').onclick=()=>hiringReset($('hiring-role').value);
  return;
 }
 if(g.stage==="review"){
  $('page-content').innerHTML=intro+`<div class="page-heading"><div><h3>${esc(g.role)}</h3><p class="muted">Three applicants · ${progress}/3 interviews completed</p></div><button class="button" id="hiring-change-role">Change role</button></div><div class="hiring-candidate-list">${candidates.map((c,i)=>`<article class="hiring-candidate"><div><h3>${esc(c.name)}</h3><p>${esc(c.experience)} · ${esc(c.education)}</p><p class="tiny muted">Skills: ${c.skills.map(esc).join(" · ")}</p><p class="tiny">${g.interviews[c.name]?'Interview completed':'Interview pending'}</p></div><button class="button ${g.interviews[c.name]?'':'primary'}" data-interview="${i}">${g.interviews[c.name]?'Review interview':'Interview candidate'}</button></article>`).join('')}</div><div class="hiring-footer"><p class="muted tiny">Interview all three candidates before making your final decision.</p><button class="button primary" id="hiring-compare" ${progress<3?'disabled':''}>Compare candidates</button></div>`;
  $('hiring-change-role').onclick=()=>{g.stage="intro";renderHiringSimulator()};
  $('page-content').querySelectorAll('[data-interview]').forEach(b=>b.onclick=()=>{g.candidate=Number(b.dataset.interview);g.question=0;g.stage="interview";renderHiringSimulator()});
  $('hiring-compare').onclick=()=>{if(progress===3){g.stage="compare";renderHiringSimulator()}};
  return;
 }
 if(g.stage==="interview"){
  const c=candidates[g.candidate],qs=[
   {q:"Tell me how you would approach a difficult problem in this role.",a:c.answers[0]},
   {q:"How do you make sure your work is accurate and reliable?",a:c.answers[1]},
   {q:"Describe how you work with people who have different priorities.",a:c.answers[2]}
  ];
  $('page-content').innerHTML=intro+`<p class="tiny muted"><a href="#" id="hiring-back">Back to applicants</a> · Interview ${g.candidate+1} of 3</p><h3>${esc(c.name)}</h3><p class="muted">${esc(c.experience)} · ${esc(c.education)}</p><div class="hiring-question"><p class="tiny muted">QUESTION ${g.question+1} OF 3</p><h3>${esc(qs[g.question].q)}</h3><div class="hiring-answer">${esc(qs[g.question].a)}</div><p class="tiny muted">Evaluate the answer against the role requirements. The game uses the same structured rubric for all applicants.</p><button class="button primary" id="hiring-next-question">${g.question===2?'Finish interview':'Next question'}</button></div>`;
  $('hiring-back').onclick=e=>{e.preventDefault();g.stage="review";renderHiringSimulator()};
  $('hiring-next-question').onclick=()=>{
   if(!g.interviews[c.name])g.interviews[c.name]=[];
   const score=c.interviewScores[g.question];
   g.interviews[c.name][g.question]=score;
   if(g.question<2){g.question++;renderHiringSimulator()}
   else{g.stage="review";renderHiringSimulator()}
  };
  return;
 }
 if(g.stage==="compare"){
  const ranked=candidates.map(c=>({c,score:hiringCandidateScore(c)})).sort((a,b)=>b.score-a.score);
  $('page-content').innerHTML=intro+`<h3>Candidate comparison</h3><p class="muted">All applicants were assessed against the same three competencies: ${roleData.competencies.map(esc).join(", ")}.</p><div class="table-wrap"><table><thead><tr><th>Candidate</th><th>Experience</th><th>Skills assessment</th><th>Interview score</th><th>Overall</th></tr></thead><tbody>${ranked.map(x=>`<tr><td><strong>${esc(x.c.name)}</strong></td><td>${esc(x.c.experience)}</td><td>${Math.round(hiringSkillsAverage(x.c)*20)}%</td><td>${Math.round(hiringInterviewAverage(x.c)*20)}%</td><td><strong>${x.score}/100</strong></td></tr>`).join('')}</tbody></table></div><h3>Make your hiring decision</h3><p>Who would you select for ${esc(g.role)}?</p><div class="hiring-choice-list">${candidates.map(c=>`<button class="button" data-hire="${esc(c.name)}">${esc(c.name)}</button>`).join('')}</div><p class="tiny muted">The score is a learning aid, not a real hiring recommendation. Real hiring decisions require job-related evidence, consistent criteria, and human review.</p>`;
  $('page-content').querySelectorAll('[data-hire]').forEach(b=>b.onclick=()=>{g.chosen=b.dataset.hire;g.stage="result";renderHiringSimulator()});
  return;
 }
 if(g.stage==="result"){
  const chosen=candidates.find(c=>c.name===g.chosen);
  const ranked=candidates.map(c=>({c,score:hiringCandidateScore(c)})).sort((a,b)=>b.score-a.score);
  const top=ranked[0],chosenScore=hiringCandidateScore(chosen);
  const matched=top.c.name===chosen.name;
  $('page-content').innerHTML=intro+`<h3>Decision recorded: ${esc(chosen.name)}</h3><p>You selected ${esc(chosen.name)} for the fictional ${esc(g.role)} position.</p><div class="hiring-result"><p><strong>Your selection:</strong> ${chosenScore}/100</p><p><strong>Highest rubric score:</strong> ${top.c.name} (${top.score}/100)</p><p>${matched?'Your selection matched the highest-scoring applicant in this practice round.':'Your selection differed from the highest rubric score. Consider the evidence and role requirements behind that difference.'}</p><p><strong>Strengths:</strong> ${chosen.skills.map(esc).join(", ")}</p><p><strong>Consider checking:</strong> ${esc(chosen.risk)}</p></div><p class="tiny muted">This is a fictional training result. It is not connected to employee records, does not store applicant information, and must not be used to make real employment decisions. The scores are illustrative, not validated hiring science.</p><button class="button primary" id="hiring-play-again">Start another interview round</button>`;
  $('hiring-play-again').onclick=()=>{g.stage="intro";g.interviews={};g.chosen=null;renderHiringSimulator()};
 }
}

function businessOSAIStats(){
 const records=Array.isArray(state.records)?state.records:[];
 const surveys=Array.isArray(state.surveys)?state.surveys:[];
 const today=new Date();today.setHours(0,0,0,0);
 const weekEnd=new Date(today);weekEnd.setDate(weekEnd.getDate()+7);
 const withDue=records.map(record=>{
  const raw=record?.data?.dueDate||record?.data?.date||'';
  if(!/^\d{4}-\d{2}-\d{2}$/.test(String(raw)))return {...record,_aiDue:null};
  const due=new Date(`${raw}T00:00:00`);
  return {...record,_aiDue:Number.isNaN(due.getTime())?null:due};
 });
 const open=withDue.filter(record=>isOpenStatus(record?.data?.status));
 const completed=withDue.length-open.length;
 const overdue=open.filter(record=>record._aiDue&&record._aiDue<today);
 const dueSoon=open.filter(record=>record._aiDue&&record._aiDue>=today&&record._aiDue<=weekEnd);
 return {records:withDue,surveys,open,completed,overdue,dueSoon,today,weekEnd};
}
function businessOSChartCategories(records){
 const kindNames={task:'Tasks',customer:'Customers',appointment:'Appointments',legal:'Legal'};
 const counts=new Map();
 (Array.isArray(records)?records:[]).forEach(record=>{
  const data=record?.data||{};
  const raw=data.category||data.area||data.phase||data.stage||data.taskType||data.recordType||record.kind||'Other';
  const label=String(raw).trim().replace(/[_-]+/g,' ').replace(/\s+/g,' ');
  const name=kindNames[String(raw).toLowerCase()]||label||'Other';
  counts.set(name,(counts.get(name)||0)+1);
 });
 return [...counts.entries()].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]));
}
function businessOSAIChartWords(question){
 const records=Array.isArray(state.records)?state.records:[];
 if(!records.length)return 'There are no records in the current business page to explain yet. Add records to the chart and I can describe their shares in words.';
 const q=String(question||'').toLocaleLowerCase();
 const half=/first half|earlier half|beginning half/.test(q);
 const later=/second half|later half/.test(q);
 let source=records,basis='current records';
 if(half||later){
  const dated=records.filter(record=>record.created_at&&Number.isFinite(Date.parse(record.created_at))).slice().sort((a,b)=>Date.parse(a.created_at)-Date.parse(b.created_at));
  if(dated.length<2)return 'I can explain the chart shares, but I cannot split the startup into halves because these records do not have enough recorded creation dates.';
  source=half?dated.slice(0,Math.ceil(dated.length/2)):dated.slice(Math.floor(dated.length/2));
  basis=half?'the earlier half of dated records, ordered by creation date':'the later half of dated records, ordered by creation date';
 }
 const ranked=businessOSChartCategories(source);
 const total=source.length;
 const major=ranked.filter(([,n])=>n/total>=0.05);
 const minor=ranked.filter(([,n])=>n/total<0.05);
 const parts=major.map(([name,n])=>name.toLocaleLowerCase()+' ('+((n/total)*100).toFixed(2)+'%)');
 const minorCount=minor.reduce((sum,[,n])=>sum+n,0);
 if(minorCount)parts.push('a mixture of smaller categories ('+((minorCount/total)*100).toFixed(2)+'%)');
 const joined=parts.length===1?parts[0]:parts.length===2?parts[0]+' and '+parts[1]:parts.slice(0,-1).join(', ')+', and '+parts.at(-1);
 return 'In '+basis+', '+source.length+' charted record(s) were split across '+joined+'. These percentages describe the category mix of saved records; they do not measure time spent unless the records themselves track time.';
}
function businessOSAIReply(question){
 const q=String(question||'').toLocaleLowerCase();
 if(/chart|graph|visual|first half|second half/.test(q))return businessOSAIChartWords(question);
 const stats=businessOSAIStats();
 const recordTitle=record=>String(record?.data?.recordTitle||record?.data?.title||record?.data?.name||record?.data?.customerName||record?.data?.projectName||record?.data?.taskName||'Untitled item');
 const formatDate=record=>record?String(record.data?.dueDate||record.data?.date||''):'';
 const sortedOpen=stats.open.slice().sort((a,b)=>{
  const ad=a._aiDue?.getTime()??Number.MAX_SAFE_INTEGER,bd=b._aiDue?.getTime()??Number.MAX_SAFE_INTEGER;
  return ad-bd||String(a.updated_at||a.created_at||'').localeCompare(String(b.updated_at||b.created_at||''));
 });
 if(/survey|feedback|response/.test(q)){
  if(!stats.surveys.length)return 'There are no surveys in the current business page yet. If feedback would help you decide what to do next, create a short survey with one clear question.';
  const openSurveys=stats.surveys.filter(survey=>normalizeStatus(survey.status)==='open').length;
  const draftSurveys=stats.surveys.filter(survey=>normalizeStatus(survey.status)==='draft').length;
  return `This business page has ${stats.surveys.length} survey(s): ${openSurveys} open and ${draftSurveys} draft. Review responses for the open surveys, then close any survey that has reached its deadline.`;
 }
 if(/revenue|income|expense|profit|money|sales|financial/.test(q)){
  const totals=moneyTotals();
  if(!totals.rows.length)return 'I do not see financial transactions in this business page yet. Add income and expense entries before asking me to summarize money results.';
  return `Recorded cleared income is ${moneyFmt(totals.income)}, cleared expenses are ${moneyFmt(totals.expenses)}, and the recorded net is ${moneyFmt(totals.net)}. There are ${totals.rows.filter(row=>normalizeStatus(row.data.status)==='pending').length} pending transaction(s). These are sums of entered records, not a forecast or financial advice.`;
 }
 if(/overdue|due|deadline|urgent|attention|risk|late|today/.test(q)){
  const urgent=stats.overdue.length?stats.overdue:stats.dueSoon;
  if(urgent.length){
   const list=urgent.slice(0,3).map(record=>`${recordTitle(record)}${formatDate(record)?` (due ${formatDate(record)})`:''}`).join('; ');
   return stats.overdue.length?`I found ${stats.overdue.length} open item(s) past their due date. Start by checking: ${list}. Confirm each date and assign an owner before changing its status.`:`I found ${stats.dueSoon.length} open item(s) due within seven days. First check: ${list}. Confirm who owns the next action.`;
  }
  return 'I do not see an overdue or next-seven-days due date on open records. Check that important tasks have due dates and owners so this view stays useful.';
 }
 if(/complete|progress|status|finished|done/.test(q)){
  return `This business page has ${stats.records.length} record(s): ${stats.completed} marked complete or closed and ${stats.open.length} still open. ${stats.open.length?'Start with the open item that has the nearest due date.':'There are no open items to follow up right now.'}`;
 }
 if(/next|tip|recommend|priorit|what should|action|plan/.test(q)){
  if(stats.overdue.length){const item=stats.overdue[0];return `A useful next step is to review “${recordTitle(item)}” (due ${formatDate(item)||'date not recorded'}), confirm the owner, and decide whether to complete it or update the due date.`;}
  if(sortedOpen[0]){const item=sortedOpen[0];return `A useful next step is to review “${recordTitle(item)}”${formatDate(item)?` (due ${formatDate(item)})`:''}, confirm its owner, and add one measurable action with a date.`;}
  if(!stats.records.length)return 'Start by adding one real work item with an owner, a clear next action, and a target date. Then I can summarize progress and due dates.';
  return 'All recorded items are marked complete or closed. Choose the next goal, then add one small measurable step with an owner and due date.';
 }
 const overdue=stats.overdue.length;
 const soon=stats.dueSoon.length;
 return `For ${state.business?.name||'this business page'}: ${stats.records.length} record(s), ${stats.open.length} open, ${stats.completed} complete/closed, ${overdue} overdue, and ${soon} due within seven days. ${stats.surveys.length} survey(s) are configured. Ask about overdue items, progress, surveys, or recorded income and expenses for a focused answer.`;
}
const reviewPages={
 'Workload':['task','status','priority','Projects & Tasks'],
 'Operations review':['industry','recordTypeLabel','status','Industry Workspace'],
 'Customer activity':['customer','relationship','organization','Customers'],
 'Appointment trends':['appointment','status','contact','Appointments'],
 'Team activity':['task','owner','status','Projects & Tasks'],
 'Revenue analysis':['income','category','contact','Money'],
 'Expense analysis':['expense','category','contact','Money']
};
function reviewRows(kind){
 const financial=['income','expense'].includes(kind);
 const source=kind==='industry'?industryRows():state.records.filter(r=>financial?r.kind==='finance'&&normalizeStatus(r.data.direction)===kind&&normalizeStatus(r.data.status||'Cleared')==='cleared':r.kind===kind&&(kind!=='task'||!['offer','industry','business_tool','audit_log'].includes(r.data.recordType)));
 return source.map(({data:d,created_at})=>({...d,day:String(financial||kind==='appointment'?d.date||'':created_at||'').slice(0,10),weight:financial?Math.max(0,Number(d.amount)||0):1}));
}
function distribution(rows,key,title,currency=false){
 const totals=new Map();
 for(const r of rows){
  const name=String(r[key]||'Unspecified');
  totals.set(name,(totals.get(name)||0)+r.weight);
 }
 const pairs=[...totals].sort((a,b)=>b[1]-a[1]),max=pairs[0]?.[1]||1;
 return `<figure><figcaption>${title}</figcaption>${pairs.slice(0,8).map(([label,value])=>`<div class="rank"><span>${escapeHtml(label)}</span><b>${currency?moneyFmt(value):value}</b><i style="width:${100*value/max}%"></i></div>`).join('')||'<p>No records in this selection.</p>'}${pairs.length>8?'<small>Top eight shown</small>':''}</figure>`;
}
function reviewTrend(rows,n,currency){
 const now=new Date();
 const periods=Array.from({length:n},(_,i)=>{
  const day=new Date(now.getFullYear(),now.getMonth()+1-n+i,1);
  const amount=rows.filter(r=>r.day.startsWith(localDateISO(day).slice(0,7))).reduce((a,r)=>a+r.weight,0);
  return [day.toLocaleDateString(undefined,{month:'short'}),amount];
 });
 const peak=Math.max(...periods.map(p=>p[1]))||1;
 return '<div class="history-scroll"><div class="history">'+periods.map(([label,value])=>`<div><small>${currency?moneyFmt(value):value}</small><i style="height:${125*value/peak}px"></i>${label}</div>`).join('')+'</div></div>';
}
function renderReview(){
 const [kind,first,second,target]=reviewPages[state.page], rows=reviewRows(kind);
 const currency=target==='Money',labels={recordTypeLabel:'Record type',status:'Status',priority:'Priority',owner:'Assigned to',category:'Category',contact:'Contact',organization:'Organization',relationship:'Relationship'};
 const dateLabel=currency?'Transaction date':kind==='appointment'?'Appointment date':'Date added';
 $('page-content').innerHTML=`<section class="analysis"><h2>${state.page}</h2><div class="toolbar"><label>Period<select id="review-period"><option value="3">3 months</option><option selected value="6">6 months</option><option value="12">12 months</option></select></label>
 <label>${labels[first]}<select id="review-segment"><option value="">All</option>${[...new Set(rows.map(r=>r[first]).filter(Boolean))].map(x=>'<option>'+escapeHtml(String(x))+'</option>').join('')}</select></label>
 <button class="button" data-goto="${target}">Open ${target}</button></div><div id="review-body"></div></section>`;
 function draw(){
  const n=Number($('review-period').value),now=new Date(),start=localDateISO(new Date(now.getFullYear(),now.getMonth()+1-n,1)),end=localDateISO(new Date(now.getFullYear(),now.getMonth()+1,1));
  const filtered=rows.filter(r=>!$('review-segment').value||r[first]===$('review-segment').value);
  const selected=filtered.filter(r=>r.day>=start&&r.day<end);
  const total=selected.reduce((a,r)=>a+r.weight,0);
  $('review-body').innerHTML=`<h3>${currency?moneyFmt(total)+' cleared · ':''}${selected.length} records</h3><p>${dateLabel} · ${start} through the current month · ${filtered.filter(r=>!r.day).length} undated excluded</p>
  ${reviewTrend(selected,n,currency)}<div class="splits">${distribution(selected,first,labels[first],currency)}${distribution(selected,second,labels[second],currency)}</div>
  <h3>Matching records</h3><div class="table-wrap"><table><thead><tr><th>${dateLabel}</th><th>Name</th><th>${labels[first]}</th><th>${currency?'Amount':labels[second]}</th></tr></thead><tbody>${selected.sort((a,b)=>b.day.localeCompare(a.day)).map(r=>`<tr><td>${escapeHtml(r.day)}</td><td>${escapeHtml(r.title||r.name||r.recordTitle||'Untitled')}</td><td>${escapeHtml(r[first]||'—')}</td><td>${currency?moneyFmt(r.weight):escapeHtml(r[second]||'—')}</td></tr>`).join('')}</tbody></table></div>`;
  $('review-body').insertAdjacentHTML('beforeend','<h3>Record details</h3><div class="directory">'+sectionDirectory(selected.map(r=>({...r,label:r.name||r.title||r.recordTitle})),first)+'</div>');
 }
 $('review-period').onchange=$('review-segment').onchange=draw;draw();bindGoto();
}
function renderAIAdvisor(){
 const m=moneyTotals(),tasks=reviewRows('task'),contacts=reviewRows('customer'),appointments=reviewRows('appointment');
 $('page-content').innerHTML=`<section class="analysis"><h2>Business statistics</h2>
 <p>Financial totals include cleared transactions only.</p>
 <h3>${moneyFmt(m.profit)} profit · ${m.income?(100*m.profit/m.income).toFixed(1)+'% margin':'Margin unavailable'}</h3>
 <p>${moneyFmt(m.income)} income · ${moneyFmt(m.expenses)} expenses · ${moneyFmt(m.pending)} pending</p>
 <h3>Monthly cash flow</h3><p>Income in green, expenses in orange · Six months by transaction date</p>${cashHistory(6)}
 <div class="splits">${distribution(reviewRows('income'),'category','Revenue by category',true)}${distribution(reviewRows('expense'),'category','Spending by category',true)}
 ${distribution(tasks,'status','Task status')}${distribution(tasks,'priority','Task priority')}
 ${distribution(contacts,'relationship','Customer relationships')}${distribution(appointments,'status','Appointments')}</div>
 <h3>Tasks added each month</h3>${reviewTrend(tasks,6,false)}
 <h3>Customers added each month</h3>${reviewTrend(contacts,6,false)}</section>`;
}
function renderPage(){
  $('page-content').classList.toggle('workspace-home',state.page==='Overview'&&!['section','sections'].includes(route[0]));
  if(renderPath())return;
  $('page-content').classList.toggle('editorial-page',state.page!=='Overview');
  const activeNav=document.querySelector(`#main-nav [data-page="${CSS.escape(state.page)}"]`);$('page-title').textContent=activeNav?.textContent?.trim()||state.page;$('page-eyebrow').textContent=state.business?.name?.toUpperCase()||'WORKSPACE';
  if(activeNav)activeNav.closest('details').open=true;
  if(Object.hasOwn(reviewPages,state.page))return renderReview();
  if(state.page==='Hiring Simulator')return renderHiringSimulator();
  if(state.page==='Price comparison')return renderPriceComparison();
  if(state.page==='Strategy Lab'){state.toolTab='strategy';return renderBusinessTools()}
  if(state.page==='Reports & Intelligence')return renderReportsIntelligence();
  if(state.page==='Global Search')return renderGlobalSearch();
  if(state.page==='Alerts & Reminders')return renderAlertsReminders();
  if(state.page==='Audit Log')return renderAuditLog();
  if(state.page==='Team Messages')return renderTeamMessages();
  if(state.page==='AI Advisor')return renderAIAdvisor();
  if(jobProfile().type==='specialized')return renderSpecializedPage();
  const records=state.records, surveys=state.surveys;
  if(state.page==='Overview')return renderOverview();
  if(state.page==='Money')return renderMoney();
  if(state.page==='Industry Workspace')return renderIndustryWorkspace();
  if(state.page==='Analytics')return renderAnalytics();
  if(state.page==='Business Tools')return renderBusinessTools();
  if(state.page==='Surveys')return renderSurveys();
  if(state.page==='Team & Access')return renderTeam();
  if(state.page==='Settings')return renderSettings();
  if(state.page==='Business Management')return renderRecordPage('legal');
  if(state.page==='Projects & Tasks')return renderRecordPage('task');
  if(state.page==='Customers')return renderRecordPage('customer');
  if(state.page==='Appointments')return renderRecordPage('appointment');
  $('page-content').innerHTML='<div class="empty">Choose a section.</div>';
}
function stat(label,value,note=''){return `<div class="card stat-card"><div class="stat-label">${escapeHtml(label)}</div><div class="stat-value">${escapeHtml(value)}</div><div class="stat-note">${escapeHtml(note)}</div></div>`}
function count(kind){return state.records.filter(r=>r.kind===kind).length}
function renderSpecializedPage(){
 const key=state.page;
 if(key==='Overview')return renderSpecializedOverview();
 if(key==='Industry Workspace')return renderSpecializedOperations();
 if(key==='Business Management')return renderSpecializedRegister('legal',jobProfile().nav['Business Management']||'Administration Register');
 if(key==='Projects & Tasks')return renderSpecializedRegister('task',jobProfile().nav['Projects & Tasks']||'Work Register');
 if(key==='Customers')return renderSpecializedRegister('customer',jobProfile().nav.Customers||'People & Contacts');
 if(key==='Appointments')return renderSpecializedRegister('appointment',jobProfile().nav.Appointments||'Schedules & Events');
 if(key==='Money')return renderMoney();
 if(key==='Analytics')return renderAnalytics();
 if(key==='Surveys')return renderSurveys();
 if(key==='Team & Access')return renderTeam();
 if(key==='Business Tools')return renderBusinessTools();
 if(key==='Settings')return renderSettings();
 $('page-content').innerHTML='<div class="empty">Choose an administrative section.</div>';
}
function renderSpecializedOverview(){
 const p=jobProfile(),rows=industryRows(),open=rows.filter(r=>isOpenStatus(r.data.status));
 const upcoming=rows.filter(r=>isOpenStatus(r.data.status)&&isValidDateOnly(String(r.data.dueDate||''))&&r.data.dueDate>=localDateISO()).sort((a,b)=>a.data.dueDate.localeCompare(b.data.dueDate)).slice(0,6);
 const types=p.recordTypes||p.fields.find(f=>f[0]==='recordTypeLabel')?.[3]?.split(',')||[];
 const metrics=p.metrics.map((label,i)=>{const type=types[i]||types[0];return {label,value:rows.filter(r=>type&&String(r.data.recordTypeLabel||'').toLowerCase()===type.toLowerCase()).length}});
  const audience=p.audience?`Built for ${p.audience}. `:'';
  const guide=p.steps?.length?`<section class="card founder-start-here"><h3 style="margin-top:0">A good place to start</h3><ol class="founder-steps">${p.steps.map((step,i)=>`<li><span>${i+1}</span><p>${escapeHtml(step)}</p></li>`).join('')}</ol></section>`:'';
  $('page-content').innerHTML=`<div class="page-heading"><div><h2>${escapeHtml(p.label)}</h2><p class="muted tiny">${audience}${escapeHtml(p.focus)}.</p></div><span class="pill">${escapeHtml(p.category||'Workspace')}</span></div>${guide}<div class="grid">${metrics.map(m=>stat(m.label,m.value,'Recorded workspace data')).join('')}${stat('Open items',open.length,'Need a next step')}${stat('Upcoming items',upcoming.length,'Have a future date')}</div><h3 class="section-title">Open work</h3><div class="table-wrap"><table><thead><tr><th>Record</th><th>Type</th><th>Status</th><th>Responsible</th><th>Target date</th></tr></thead><tbody>${open.slice(0,8).map(r=>`<tr><td>${escapeHtml(r.data.recordTitle||'Untitled')}</td><td>${escapeHtml(r.data.recordTypeLabel||'—')}</td><td>${escapeHtml(r.data.status||'—')}</td><td>${escapeHtml(r.data.owner||r.data.assignedTeam||'—')}</td><td>${escapeHtml(r.data.dueDate||'—')}</td></tr>`).join('')||'<tr><td colspan="5" class="empty">Nothing needs follow-up yet. Add an item when you have a next step.</td></tr>'}</tbody></table></div><h3 class="section-title">Next dates</h3><div class="list">${upcoming.map(r=>`<div class="list-item"><div><strong>${escapeHtml(r.data.recordTitle||'Untitled')}</strong><small>${escapeHtml(r.data.recordTypeLabel||'Record')} · ${escapeHtml(r.data.status||'Planned')}</small></div><span class="pill">${escapeHtml(r.data.dueDate)}</span></div>`).join('')||'<p class="muted tiny">No future dates saved.</p>'}</div>`;
 bindGoto();
}
function renderSpecializedOperations(){
 const p=jobProfile(),rows=industryRows(),types=p.recordTypes||p.fields.find(f=>f[0]==='recordTypeLabel')?.[3]?.split(',')||[];
  $('page-content').innerHTML=`<div class="page-heading"><div><h2>${escapeHtml(p.label)} work</h2><p class="muted tiny">${p.audience?`For ${escapeHtml(p.audience)}. `:''}${escapeHtml(p.focus)}.</p>${p.steps?.[0]?`<p class="tiny"><strong>First step:</strong> ${escapeHtml(p.steps[0])}</p>`:''}</div>${canEdit()?'<button class="button primary" id="industry-add">＋ Add record</button>':''}</div><div class="grid">${p.metrics.map((m,i)=>stat(m,rows.filter(r=>String(r.data.recordTypeLabel||'').toLowerCase()===String(types[i]||'').toLowerCase()).length,'Recorded items')).join('')}${stat('Open items',rows.filter(r=>isOpenStatus(r.data.status)).length,'Need a next step')}</div><h3 class="section-title">${escapeHtml(p.label)} register</h3><div class="toolbar"><input id="special-search" placeholder="Search records…"><span class="tiny muted">${rows.length} records</span></div><div class="table-wrap"><table><thead><tr><th>Record</th><th>Type</th><th>Status</th><th>Responsible</th><th>Target date</th><th>Actions</th></tr></thead><tbody>${rows.map(r=>`<tr><td><strong>${escapeHtml(r.data.recordTitle||'Untitled')}</strong><small class="muted">${escapeHtml(r.data.reference||r.data.location||'')}</small></td><td>${escapeHtml(r.data.recordTypeLabel||'—')}</td><td>${escapeHtml(r.data.status||'—')}</td><td>${escapeHtml(r.data.owner||'—')}</td><td>${escapeHtml(r.data.dueDate||'—')}</td><td><button class="button" data-industry-edit="${r.id}">Edit</button>${canAdmin()?` <button class="button danger" data-industry-delete="${r.id}">Delete</button>`:''}</td></tr>`).join('')||'<tr><td colspan="6" class="empty">No records yet. Add the first item to start this register.</td></tr>'}</tbody></table></div><p class="tiny muted" style="margin-top:12px">Keep notes focused on work details. Avoid adding private information that the workspace does not need.</p>`;
 $('industry-add')?.addEventListener('click',()=>openRecordDialog('industry'));
 $('page-content').querySelectorAll('[data-industry-edit]').forEach(b=>b.onclick=()=>openRecordDialog('industry',rows.find(r=>r.id===b.dataset.industryEdit)));
 $('page-content').querySelectorAll('[data-industry-delete]').forEach(b=>b.onclick=()=>deleteRecord(b.dataset.industryDelete));
 $('special-search')?.addEventListener('input',e=>{const q=e.target.value.toLowerCase();$('page-content').querySelectorAll('tbody tr').forEach(tr=>tr.classList.toggle('hidden',!tr.textContent.toLowerCase().includes(q)))});
}
function renderSpecializedRegister(kind,title){return renderRecordPage(kind,title)}
function collectFields(title,markup,action,setup,read,host=null){
 if(host?.firstElementChild){
  host.querySelector('input,select,textarea')?.focus();
  return Promise.resolve(null);
 }
 return new Promise(resolve=>{
  const dialog=document.createElement(host?'section':'dialog');
  dialog.className='workspace-editor';
  dialog.setAttribute('aria-labelledby','editor-title');
  dialog.innerHTML='<form><h2 id="editor-title">'+escapeHtml(title)+'</h2>'+markup+
   '<footer><button type="button" class="button" data-cancel>Cancel</button><button class="button primary" type="submit">'+escapeHtml(action)+'</button></footer></form>';
  (host||document.body).append(dialog);
  const form=dialog.querySelector('form');
  let result=null;
  const opener=document.activeElement;
  const finish=()=>{
   dialog.remove();
   if(host&&opener?.isConnected)opener.focus({preventScroll:true});
   resolve(result);
  };
  if(host){
   dialog.close=finish;
   dialog.onkeydown=e=>{if(e.key==='Escape'){e.preventDefault();finish()}};
  }else dialog.onclose=finish;
  form.querySelector('[data-cancel]').onclick=()=>dialog.close();
  form.oninput=e=>e.target.setCustomValidity('');
  form.onsubmit=e=>{
   e.preventDefault();
   for(const field of form.querySelectorAll('[required]')){
    if(!field.value.trim()){field.setCustomValidity('Enter a value.');field.reportValidity();return}
   }
   result=read(form);
   if(result!==null)dialog.close();
  };
  setup(form);
  if(host){
   form.querySelector('input,select,textarea')?.focus({preventScroll:true});
   dialog.scrollIntoView({block:'start'});
  }else dialog.showModal();
 });
}
function choiceField(label,choices,value=''){
 return '<label>'+escapeHtml(label)+'<select required><option value="">Choose an answer</option>'+choices.map(v=>'<option'+(v===value?' selected':'')+'>'+escapeHtml(v)+'</option>').join('')+'</select></label>';
}
function singleField(title,label,choices,value){
 return collectFields(title,choices?choiceField(label,choices,value):'<label>'+escapeHtml(label)+'<input required autofocus></label>','Save',()=>{},form=>form.querySelector('[required]').value.trim());
}
function surveyDraft(){
 return collectFields('New survey','<label>Survey title<input required autofocus placeholder="Customer feedback"></label><div class="questions"></div><button class="button" type="button" data-add>+ Add question</button>','Save draft',form=>{
  const list=form.querySelector('.questions');
  function refresh(){
   [...list.children].forEach((row,i)=>{
    row.querySelector('legend').textContent='Question '+(i+1);
    row.querySelector('[data-up]').disabled=!i;
    row.querySelector('[data-down]').disabled=i===list.children.length-1;
    row.querySelector('[data-remove]').disabled=list.children.length===1;
   });
  }
  function add(){
   const row=document.createElement('fieldset');
   row.innerHTML='<legend></legend><label>Question text<input required placeholder="What could we improve?"></label><label>Answer type<select><option>Short answer</option><option>Multiple choice</option><option>Dropdown</option><option>Rating</option><option>Yes / No</option></select></label><label hidden>Options, one per line<textarea disabled rows="3"></textarea></label><div class="row-actions"><button type="button" class="button" data-up>Move up</button><button type="button" class="button" data-down>Move down</button><button type="button" class="button" data-remove>Remove</button></div>';
   const type=row.querySelector('select'),options=row.querySelector('textarea');
   type.onchange=()=>{
    options.disabled=options.parentElement.hidden=!['Multiple choice','Dropdown'].includes(type.value);
    options.setCustomValidity('');
   };
   row.querySelector('[data-up]').onclick=()=>{list.insertBefore(row,row.previousElementSibling);refresh()};
   row.querySelector('[data-down]').onclick=()=>{list.insertBefore(row.nextElementSibling,row);refresh()};
   row.querySelector('[data-remove]').onclick=()=>{row.remove();refresh()};
   list.append(row);refresh();
   if(list.children.length>1)row.querySelector('input').focus();
  }
  form.querySelector('[data-add]').onclick=add;
  add();
 },form=>{
  const questions=[];
  for(const row of form.querySelectorAll('fieldset')){
   const field=row.querySelector('textarea');
   const options=field.disabled?[]:[...new Set(field.value.split('\n').map(v=>v.trim()).filter(Boolean))];
   if(!field.disabled&&options.length<2){field.setCustomValidity('Enter at least two different options.');field.reportValidity();return null}
   questions.push({id:String(questions.length+1),text:row.querySelector('input').value.trim(),type:row.querySelector('select').value,options});
  }
  return {title:form.querySelector('input').value.trim(),questions};
 },$('survey-editor'));
}
function cashHistory(count){
 const now=new Date();
 const months=Array.from({length:count},(_,i)=>{
  const date=new Date(now.getFullYear(),now.getMonth()+1-count+i,1);
  return {key:localDateISO(date).slice(0,7),label:date.toLocaleDateString(undefined,{month:'short'}),income:0,expense:0};
 });
 for(const {data} of moneyRows()){
  const month=months.find(m=>m.key===String(data.date||'').slice(0,7));
  const direction=normalizeStatus(data.direction);
  if(month&&['income','expense'].includes(direction)&&normalizeStatus(data.status||'Cleared')==='cleared')
   month[direction]+=Math.max(0,Number(data.amount)||0);
 }
 const max=Math.max(1,...months.flatMap(m=>[m.income,m.expense]));
 return months.map(m=>`<div class="ledger-month"><strong>${m.label}</strong>${['income','expense'].map(k=>`<div><i style="width:${100*m[k]/max}%"></i><span><span class="visually-off">${k} </span>${escapeHtml(moneyFmt(m[k]))}</span></div>`).join('')}</div>`).join('');
}
function dashboardReport(tasks,due,today){
 const late=tasks.filter(t=>due(t)&&due(t)<today).length;
 const current=tasks.filter(t=>due(t)===today).length;
 const later=tasks.filter(t=>due(t)>today).length;
 const groups=[['Overdue',late,'#b34432'],['Today',current,'#cd8923'],['Upcoming',later,'#386ab0'],['No date',tasks.length-late-current-later,'#80928e']];
 return `<section class="report-strip"><div><div class="report-heading"><h3>Cash flow</h3><select aria-label="Cash flow period" id="cash-period"><option value="3">3 months</option><option selected value="6">6 months</option><option value="12">12 months</option></select></div>
 <p class="tiny muted">Cleared, dated transactions · <b style="color:#007663">Income</b> / <b style="color:#a74829">Expenses</b></p>
 <div id="cash-history">${cashHistory(6)}</div></div>
 <div><h3>Task deadlines</h3><p class="tiny muted">${tasks.length} open</p>
 <div class="due-bar">${groups.map(([,n,color])=>`<i style="background:${color};width:${100*n/(tasks.length||1)}%"></i>`).join('')}</div>
 ${groups.map(([label,n,color])=>`<div class="due-line"><i style="background:${color}"></i>${label}<strong>${n}</strong></div>`).join('')}</div></section>`;
}

function renderOverview(){
  const tasks=state.records.filter(r=>r.kind==='task'&&!['offer','industry','business_tool','audit_log'].includes(r.data.recordType));
  const openTasks=tasks.filter(r=>isOpenStatus(r.data.status));
  const dueDate=r=>{const value=String(r.data.due_date||r.data.dueDate||'').slice(0,10);return isValidDateOnly(value)?value:''};
  const today=localDateISO();
  const focusTasks=openTasks.slice().sort((a,b)=>{const ad=dueDate(a)||'9999-12-31',bd=dueDate(b)||'9999-12-31';return ad.localeCompare(bd)||String(b.created_at||'').localeCompare(String(a.created_at||''))}).slice(0,6);
  const money=moneyTotals(),ops=industryRows(),recent=state.records.slice(0,4);
  const dueLabel=r=>{const date=dueDate(r);if(!date)return 'No due date';if(date<today)return `Overdue · ${date}`;if(date===today)return 'Due today';return date};
  $('page-content').innerHTML=`
  <div class="page-heading"><div><h2>Today</h2><p class="muted tiny">${escapeHtml(new Intl.DateTimeFormat(undefined,{weekday:'long',month:'long',day:'numeric'}).format(new Date()))} · ${escapeHtml(state.business?.name||industry().label)}</p></div><span class="pill">${escapeHtml(role())}</span></div>
  ${canEdit()?`<div class="toolbar overview-quick-actions"><button class="button primary" data-overview-add="task">＋ Add task</button><button class="button" data-overview-add="finance">＋ Record income or expense</button><button class="button" data-overview-add="customer">＋ Add customer</button></div>`:''}
  <div class="grid overview-key-numbers">${stat('Open tasks',openTasks.length,'Still to do')}${stat('Actual revenue',moneyFmt(money.income),'Cleared income')}${stat('Net profit',moneyFmt(money.profit),'Cleared income minus expenses')}</div>
  ${queueSummary()}
  ${dashboardReport(openTasks,dueDate,today)}
  <div class="two-col" style="margin-top:16px">
   <section class="card"><div class="page-heading"><div><h3 style="margin:0">Open tasks</h3><p class="tiny muted">Sorted by due date.</p></div><button class="button" data-goto="Projects & Tasks">All tasks</button></div>
    <div class="list">${focusTasks.map(r=>`<div class="list-item"><div><strong>${escapeHtml(r.data.title||'Untitled task')}</strong><small>${escapeHtml(r.data.status||'Not started')} · ${escapeHtml(r.data.priority||'Normal')}</small></div><div class="row-actions"><span class="pill ${dueDate(r)&&dueDate(r)<today?'red':''}">${escapeHtml(dueLabel(r))}</span><button class="button" data-overview-edit="${escapeHtml(r.id)}">Open</button></div></div>`).join('')||'<div class="empty">You’re clear. Add a task when something needs tracking.</div>'}</div>
   </section>
   <section class="card"><div class="page-heading"><div><h3 style="margin:0">Operations</h3><p class="tiny muted">${escapeHtml(industry().label)} records</p></div><button class="button" data-goto="Industry Workspace">Open</button></div>
    <div class="list">${ops.slice(0,4).map(r=>`<div class="list-item"><div><strong>${escapeHtml(r.data.recordTitle||'Untitled')}</strong><small>${escapeHtml(r.data.recordTypeLabel||'Work item')} · ${escapeHtml(r.data.status||'Planned')}</small></div><span class="pill">${escapeHtml(r.data.dueDate||'No date')}</span></div>`).join('')||'<div class="empty">No operations records yet. Add one when you need an industry-specific register.</div>'}</div>
   </section>
  </div>
  <section class="card" style="margin-top:16px"><div class="page-heading"><div><h3 style="margin:0">Recent activity</h3><p class="tiny muted">Last four entries.</p></div><button class="button" data-goto="Global Search">Find a record</button></div>
   <div class="list">${recent.map(r=>`<div class="list-item"><div><strong>${escapeHtml(r.data.title||r.data.recordTitle||r.data.name||'Untitled record')}</strong><small>${escapeHtml(r.kind)} · ${r.created_at?new Date(r.created_at).toLocaleDateString():'Recently added'}</small></div></div>`).join('')||'<div class="empty">Nothing here yet. Add a task, customer, or transaction to get started.</div>'}</div>
  </section>`;
  $('cash-period').onchange=e=>{$('cash-history').innerHTML=cashHistory(Number(e.target.value))};
  bindGoto();
  $('page-content').querySelectorAll('[data-overview-add]').forEach(b=>b.addEventListener('click',()=>openRecordDialog(b.dataset.overviewAdd)));
  $('page-content').querySelectorAll('[data-overview-edit]').forEach(b=>b.addEventListener('click',()=>openRecordDialog('task',tasks.find(r=>r.id===b.dataset.overviewEdit))));
}
const CLOSED_RECORD_STATUSES=new Set(['complete','completed','closed','done','paid','cancelled','canceled','archived','resolved','inactive','delivered','published','retired','fulfilled','declined','passed','not buying','not pursuing','reviewed']);
function normalizeStatus(value){return String(value??'').trim().toLocaleLowerCase().replace(/[_-]+/g,' ').replace(/\s+/g,' ')}
function isClosedStatus(value){return CLOSED_RECORD_STATUSES.has(normalizeStatus(value))}
function isOpenStatus(value){return !isClosedStatus(value)}
function hasNumericValue(value){return value!==null&&value!==undefined&&String(value).trim()!==''&&Number.isFinite(Number(value))}
function moneyRows(){return state.records.filter(r=>r.kind==='finance')}
function moneyTotals(){const rows=moneyRows();const cleared=rows.filter(r=>normalizeStatus(r.data.status||'Cleared')==='cleared');const income=cleared.filter(r=>normalizeStatus(r.data.direction)==='income').reduce((n,r)=>n+Math.max(0,Number(r.data.amount)||0),0);const expenses=cleared.filter(r=>normalizeStatus(r.data.direction)==='expense').reduce((n,r)=>n+Math.max(0,Number(r.data.amount)||0),0);const pending=rows.filter(r=>normalizeStatus(r.data.status)==='pending').reduce((n,r)=>n+Math.max(0,Number(r.data.amount)||0),0);return {rows,income,expenses,profit:income-expenses,net:income-expenses,pending}}
function offerRows(){return state.records.filter(r=>r.kind==='task'&&r.data.recordType==='offer')}
function forecastTotals(offers){const revenue=offers.reduce((n,r)=>n+Math.max(0,Number(r.data.price)||0)*Math.max(0,Number(r.data.expectedBuyers)||0),0);const directCosts=offers.reduce((n,r)=>n+Math.max(0,Number(r.data.unitCost)||0)*Math.max(0,Number(r.data.expectedBuyers)||0),0);return {revenue,directCosts,profit:revenue-directCosts}}
function industryRows(){return state.records.filter(r=>r.kind==='task'&&r.data.recordType==='industry')}
function moneyFmt(n){return new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'}).format(Number(n)||0)}
function localDateISO(date=new Date()){
 const y=date.getFullYear(),m=String(date.getMonth()+1).padStart(2,'0'),d=String(date.getDate()).padStart(2,'0');
 return `${y}-${m}-${d}`;
}
function renderMoney(){const t=moneyTotals(),offers=offerRows(),forecast=forecastTotals(offers),max=Math.max(1,t.income,t.expenses);const recent=t.rows.slice().sort((a,b)=>String(b.data.date||b.created_at).localeCompare(String(a.data.date||a.created_at))).slice(0,8);$('page-content').innerHTML=`<div class="page-heading"><div><h2>Revenue & profit</h2><p class="muted tiny">Actual results come from recorded transactions. Forecasts use selling prices, unit costs, and estimated buyers.</p></div><div class="row-actions"><button class="button" id="money-export">Export transactions</button>${canEdit()?'<button class="button" id="offer-add">＋ Add product / service</button><button class="button primary" id="money-add">＋ Add income / expense</button>':''}</div></div>
 <div class="money-grid"><div class="card money-card income-card"><div class="stat-label">Actual revenue</div><div class="money-value">${moneyFmt(t.income)}</div><div class="stat-note">Cleared income transactions</div></div><div class="card money-card expense-card"><div class="stat-label">Actual profit</div><div class="money-value ${t.profit<0?'negative':''}">${moneyFmt(t.profit)}</div><div class="stat-note">Actual revenue minus recorded expenses</div></div><div class="card money-card net-card"><div class="stat-label">Forecast revenue</div><div class="money-value">${moneyFmt(forecast.revenue)}</div><div class="stat-note">Selling price × estimated buyers</div></div><div class="card money-card pending-card"><div class="stat-label">Forecast profit</div><div class="money-value ${forecast.profit<0?'negative':''}">${moneyFmt(forecast.profit)}</div><div class="stat-note">After estimated direct costs</div></div></div>
 <div class="two-col money-panels"><div class="card"><h3 style="margin-top:0">Actual performance</h3><div class="money-flow"><div><span>Revenue</span><div class="money-track"><i class="money-in" style="width:${t.income/max*100}%"></i></div><b>${moneyFmt(t.income)}</b></div><div><span>Expenses</span><div class="money-track"><i class="money-out" style="width:${t.expenses/max*100}%"></i></div><b>${moneyFmt(t.expenses)}</b></div></div><p class="tiny muted">Actual profit is calculated only from cleared transactions entered in BusinessOS. It is not connected to a bank or accounting system.</p><p class="tiny"><strong>Pending transactions:</strong> ${moneyFmt(t.pending)} <span class="muted">(excluded from actual revenue and profit)</span></p></div><div class="card"><h3 style="margin-top:0">Forecast assumptions</h3><div class="money-snapshot"><div><span>Products / services</span><b>${offers.length}</b></div><div><span>Estimated revenue</span><b>${moneyFmt(forecast.revenue)}</b></div><div><span>Estimated direct costs</span><b>${moneyFmt(forecast.directCosts)}</b></div><div><span>Estimated gross profit</span><b>${moneyFmt(forecast.profit)}</b></div></div><p class="tiny muted">Forecasts are estimates, not guaranteed sales or accounting profit. They exclude overhead, taxes, refunds, and other costs unless recorded in transactions.</p></div></div>
 <div class="page-heading" style="margin-top:24px"><h3 style="margin:0">Products & services forecast</h3><span class="tiny muted">${offers.length} offers</span></div><div class="table-wrap"><table><thead><tr><th>Product / service</th><th>Price</th><th>Cost per sale</th><th>Estimated buyers</th><th>Forecast revenue</th><th>Forecast gross profit</th><th>Actions</th></tr></thead><tbody>${offers.map(r=>{const d=r.data,rev=(Number(d.price)||0)*(Number(d.expectedBuyers)||0),prof=((Number(d.price)||0)-(Number(d.unitCost)||0))*(Number(d.expectedBuyers)||0);return `<tr><td><strong>${escapeHtml(d.title)}</strong><div class="tiny muted">${escapeHtml(d.period||'Monthly')}</div></td><td>${moneyFmt(d.price)}</td><td>${moneyFmt(d.unitCost)}</td><td>${Number(d.expectedBuyers)||0}</td><td>${moneyFmt(rev)}</td><td class="money-amount ${prof<0?'negative':'positive'}">${moneyFmt(prof)}</td><td><div class="row-actions"><button class="button" data-offer-edit="${r.id}">Edit</button>${canAdmin()?`<button class="button danger" data-offer-delete="${r.id}">Delete</button>`:''}</div></td></tr>`}).join('')||'<tr><td colspan="7" class="empty">No products or services yet. Add prices and estimated buyers to calculate projected revenue and profit.</td></tr>'}</tbody></table></div>
 <div class="page-heading" style="margin-top:24px"><h3 style="margin:0">Actual transactions</h3><span class="tiny muted">${t.rows.length} total</span></div><div class="table-wrap"><table><thead><tr><th>Transaction</th><th>Type</th><th>Category</th><th>Date</th><th>Status</th><th>Amount</th><th>Actions</th></tr></thead><tbody>${recent.map(r=>`<tr><td><strong>${escapeHtml(r.data.title||'Untitled')}</strong><div class="tiny muted">${escapeHtml(r.data.contact||'')}</div></td><td>${escapeHtml(r.data.direction||'—')}</td><td>${escapeHtml(r.data.category||'—')}</td><td>${escapeHtml(r.data.date||'—')}</td><td>${escapeHtml(r.data.status||'Cleared')}</td><td class="money-amount">${moneyFmt(r.data.amount)}</td><td><div class="row-actions"><button class="button" data-money-edit="${r.id}">Edit</button>${canAdmin()?`<button class="button danger" data-money-delete="${r.id}">Delete</button>`:''}</div></td></tr>`).join('')||'<tr><td colspan="7" class="empty">No transactions entered yet.</td></tr>'}</tbody></table></div>`;
 $('money-add')?.addEventListener('click',()=>openRecordDialog('finance'));$('offer-add')?.addEventListener('click',()=>openRecordDialog('offer'));$('money-export').onclick=()=>downloadCsv('businessos-money-transactions.csv',[['Transaction','Type','Amount USD','Category','Date','Status','Contact','Notes'],...t.rows.map(r=>[r.data.title,r.data.direction,r.data.amount,r.data.category,r.data.date,r.data.status,r.data.contact,r.data.notes])]);
 $('page-content').querySelectorAll('[data-money-edit]').forEach(b=>b.onclick=()=>openRecordDialog('finance',t.rows.find(r=>r.id===b.dataset.moneyEdit)));$('page-content').querySelectorAll('[data-offer-edit]').forEach(b=>b.onclick=()=>openRecordDialog('offer',offers.find(r=>r.id===b.dataset.offerEdit)));$('page-content').querySelectorAll('[data-offer-delete]').forEach(b=>b.onclick=()=>deleteRecord(b.dataset.offerDelete));$('page-content').querySelectorAll('[data-money-delete]').forEach(b=>b.onclick=()=>deleteRecord(b.dataset.moneyDelete));
}
function renderIndustryWorkspace(){
 if(jobProfile().type==='specialized')return renderSpecializedOperations();
 const p=jobProfile(),ind=industry(),rows=industryRows(),types=p.recordTypes||p.fields.find(f=>f[0]==='recordTypeLabel')?.[3]?.split(',')||[];
 const metrics=ind.metrics.map((label,i)=>{const type=types[i];return {label,value:rows.filter(r=>type&&String(r.data.recordTypeLabel||'').toLowerCase()===type.toLowerCase()).length}});
 $('page-content').innerHTML=`<div class="page-heading"><div><h2>${escapeHtml(ind.label)} operations</h2><p class="muted tiny">${escapeHtml(ind.focus)} · ${ind.fields.length} purpose-built fields</p></div>${canEdit()?'<button class="button primary" id="industry-add">＋ Add record</button>':''}</div><div class="grid">${metrics.map(m=>stat(m.label,m.value,'Recorded items')).join('')}${stat('Open items',rows.filter(r=>isOpenStatus(r.data.status)).length,'Not yet completed')}</div><div class="notice" style="margin:15px 0">Configured for <b>${escapeHtml(ind.label)}</b>. Add and edit detailed records using the workspace-specific fields below. Track operational details, owners, references, and next steps. Avoid storing sensitive personal or confidential information.</div><div class="toolbar"><input id="industry-search" placeholder="Search records…" aria-label="Search industry records"><span class="tiny muted">${rows.length} records</span></div><div class="table-wrap"><table><thead><tr><th>Record</th><th>Type</th><th>Value</th><th>Status</th><th>Target date</th><th>Actions</th></tr></thead><tbody>${rows.map(r=>`<tr><td><strong>${escapeHtml(r.data.recordTitle||'Untitled')}</strong></td><td>${escapeHtml(r.data.recordTypeLabel||'—')}</td><td>${moneyFmt(r.data.value)}</td><td>${escapeHtml(r.data.status||'—')}</td><td>${escapeHtml(r.data.dueDate||'—')}</td><td><button class="button" data-industry-edit="${escapeHtml(r.id)}">Edit</button>${canAdmin()?` <button class="button danger" data-industry-delete="${escapeHtml(r.id)}">Delete</button>`:''}</td></tr>`).join('')||'<tr><td colspan="6" class="empty">No industry records yet. Add one to begin.</td></tr>'}</tbody></table></div>`;
 $('industry-add')?.addEventListener('click',()=>openRecordDialog('industry'));
 $('page-content').querySelectorAll('[data-industry-edit]').forEach(b=>b.onclick=()=>openRecordDialog('industry',rows.find(r=>r.id===b.dataset.industryEdit)));
 $('page-content').querySelectorAll('[data-industry-delete]').forEach(b=>b.onclick=()=>deleteRecord(b.dataset.industryDelete));
 $('industry-search')?.addEventListener('input',e=>{const q=e.target.value.trim().toLocaleLowerCase();$('page-content').querySelectorAll('.table-wrap tbody tr').forEach(tr=>tr.classList.toggle('hidden',!tr.textContent.toLocaleLowerCase().includes(q))) });
}

// Each register has named work lists. Counts are calculated from the same
// records and dates as the list so links never rely on cached totals.
function workLists(kind){
 const today=localDateISO(),next=new Date(),month=new Date();
 next.setDate(next.getDate()+7);month.setDate(month.getDate()+30);
 const weekEnd=localDateISO(next),monthEnd=localDateISO(month);
 const due=d=>String(d.due_date||d.dueDate||'').slice(0,10);
 const open=d=>isOpenStatus(d.status);
 const between=(v,end)=>v>=today&&v<=end;
 return ({
 task:[
 ['late','Overdue',d=>open(d)&&isValidDateOnly(due(d))&&due(d)<today],
 ['today','Due today',d=>open(d)&&due(d)===today],
 ['week','Next seven days',d=>open(d)&&due(d)>today&&due(d)<=weekEnd],
 ['unscheduled','No due date',d=>open(d)&&!due(d)],
 ['blocked','Blocked',d=>normalizeStatus(d.status)==='blocked']],
 customer:[
 ['leads','Sales leads',d=>normalizeStatus(d.relationship)==='lead'],
 ['active','Active customers',d=>normalizeStatus(d.relationship)==='active'],
 ['missing','Missing phone and email',d=>!String(d.email||'').trim()&&!String(d.phone||'').trim()],
 ['inactive','Inactive customers',d=>normalizeStatus(d.relationship)==='inactive']],
 appointment:[
 ['today','Today',d=>open(d)&&d.date===today],
 ['week','Next seven days',d=>open(d)&&d.date>today&&d.date<=weekEnd],
 ['past','Past appointments still open',d=>open(d)&&isValidDateOnly(d.date)&&d.date<today],
 ['unconfirmed','Awaiting confirmation',d=>normalizeStatus(d.status)==='scheduled'&&d.date>=today]],
 legal:[
 ['expired','Expired',d=>isValidDateOnly(d.expiry)&&d.expiry<today],
 ['renew','Expires within 30 days',d=>between(d.expiry,monthEnd)],
 ['undated','No expiry on file',d=>!d.expiry],
 ['reference','Missing reference number',d=>!d.reference]]
 })[kind]||[];
}
const registers={'Projects & Tasks':'task','Customers':'customer','Appointments':'appointment','Business Management':'legal'};
function registerRows(kind){
 return state.records.filter(r=>r.kind===kind&&!(kind==='task'&&['offer','industry','business_tool','audit_log'].includes(r.data.recordType)));
}
function queueLinks(page,kind){
 const rows=registerRows(kind);
 return workLists(kind).map(([key,label,test])=>pathLink(label+' ('+rows.filter(r=>test(r.data)).length+')',page,'list',key)).join('');
}
function workIndex(groups){
 const headings=[['Work','Reports'],['Records and tools','Reports'],['Contacts and scheduling','Feedback and reports'],['Transactions and pricing','Financial reports'],['Planning','Results'],['Staff and messages','Reports'],['Search and settings','Reports and history']];
 return '<div class="path-index">'+groups.map(group=>{
  const i=sections.indexOf(group),links=Array.from(group.querySelectorAll('[data-page]'));
  if(groups.length>1)return '<section><h2>'+pathLink(chapterTitle(group),'section',i)+'</h2></section>';
  const reports=['Workload','Operations review','Surveys','Customer activity','Expense analysis','Revenue analysis','Analytics','AI Advisor','Team activity','Appointment trends','Reports & Intelligence','Audit Log'];
  return headings[i].map((title,n)=>{
   const pages=links.filter(b=>b.dataset.page!=='Overview'&&Number(reports.includes(b.dataset.page))===n);
   return '<section><h2>'+title+'</h2>'+pages.map(b=>{
    const page=b.dataset.page,kind=registers[page];
    return pathLink(b.textContent.trim(),page)+(kind?'<div class="sub-list">'+queueLinks(page,kind)+'</div>':'');
   }).join('')+'</section>';
  }).join('');
 }).join('')+'</div>';
}
function queueSummary(){
 return '<section class="path-index"><section><h2>Due dates</h2>'+[
 ['Projects & Tasks','late','Overdue tasks'],['Projects & Tasks','today','Tasks due today'],['Appointments','today','Appointments today'],['Business Management','renew','Documents expiring within 30 days']
 ].map(([page,key,title])=>{
 const kind=registers[page],check=workLists(kind).find(x=>x[0]===key)[2];
 return pathLink(title+' ('+registerRows(kind).filter(r=>check(r.data)).length+')',page,'list',key);
 }).join('')+'</section></section>';
}
function renderRecordPage(kind,customTitle){
 const config=Object.values(kinds).find(x=>x.kind===kind);
 const all=registerRows(kind);
 const queue=route[1]==='list'&&workLists(kind).find(([key])=>key===route[2]);
 const rows=queue?all.filter(r=>queue[2](r.data)):all;
 if(queue){
  const crumbs=$('recent-pages');
  crumbs.append(' / ');
  crumbs.insertAdjacentHTML('beforeend',pathLink(queue[1],state.page,'list',queue[0]));
  $('page-title').textContent=queue[1];
 }
 const [name, ...fields]=config.fields;
 const facet=fields.find(f=>f[0]===(kind==='customer'?'relationship':'status'))||fields[0];
 const label=r=>String(r.data[name[0]]||'Untitled');
 const value=r=>String(r.data[facet[0]]||'Unspecified');
 const options=[...new Set(rows.map(value))].sort();
 const esc=escapeHtml;
 const positionKey=JSON.stringify([state.user?.id,state.business.id,state.page,queue?.[0]]);
 if(route[1]==='record'||(queue&&route[3]==='record')){
  const record=all.find(r=>String(r.id)===(queue?route[4]:route[2]));
  if(record)return recordFile(record,config,kind);
  route=[state.page];history.replaceState(null,'',pathFor(state.page));
 }
 $('page-content').innerHTML=`<div class="page-heading"><div><h2>${esc(queue?queue[1]:customTitle||config.title)}</h2><p class="muted tiny">${customTitle?'Omit confidential information.':state.mode==='offline'?'Saved on this device':'Shared workspace'}</p></div>
 <div class="row-actions">${kind==='legal'&&canAdmin()?'<button class="button" id="add-business-page">Add business page</button>':''}${canEdit()?'<button class="button primary" id="add-record">+ Add '+recordNames[kind]+'</button>':''}</div></div>
 <div class="section-links">${queue?pathLink('All records',state.page):pathLink('Work lists','section',sections.indexOf(pageLinks.find(b=>b.dataset.page===state.page).closest('.chapter')))} ${pathLink('Full register report',state.page,'report')}</div>
 <section class="register"><div class="register-controls"><input type="search" id="record-search" aria-label="Search all fields" placeholder="Search names, dates, notes…">
 <select id="record-group" aria-label="Filter by ${esc(facet[1])}"><option value="">All · ${esc(facet[1])}</option>${options.map(x=>'<option>'+esc(x)+'</option>').join('')}</select>
 <select id="record-order" aria-label="Sort records"><option value="recent">Recently updated</option><option value="name">Name A–Z</option><option value="old">Oldest first</option></select>
 <button id="record-clear" class="button">Reset</button></div>
 <div class="register-body"><div><div id="record-count"></div><div id="record-index"></div></div></div></section>`;
 $('add-record')?.addEventListener('click',()=>openRecordDialog(kind));
 $('add-business-page')?.addEventListener('click',addBusinessPage);
 const search=$('record-search'),group=$('record-group'),order=$('record-order'),index=$('record-index');
 const date=d=>d?new Date(d).toLocaleDateString():'—';
 function draw(){
  const terms=search.value.toLowerCase().trim().split(/\s+/);
  const visible=rows.filter(r=>{
   const text=config.fields.map(([k])=>r.data[k]).join(' ').toLowerCase();
   return (!group.value||value(r)===group.value)&&terms.every(t=>text.includes(t));
  });
  const when=r=>Date.parse(r.updated_at||r.created_at)||0;
  visible.sort((a,b)=>order.value==='name'?label(a).localeCompare(label(b)):order.value==='old'?when(a)-when(b):when(b)-when(a));

  $('record-count').textContent=visible.length+' of '+rows.length+' records';
  index.innerHTML=visible.map(r=>'<a href="'+esc(pathFor(state.page,...(queue?['list',queue[0]]:[]),'record',r.id))+'"><strong>'+esc(label(r))+'</strong><span>'+esc(value(r))+'</span><small>'+date(r.updated_at||r.created_at)+'</small></a>').join('')||'<p>No records to show.</p>';
  listPositions.set(positionKey,[search.value,group.value,order.value,index.scrollTop]);
 }
 search.oninput=group.onchange=order.onchange=draw;
 $('record-clear').onclick=()=>{search.value=group.value='';order.selectedIndex=0;draw()};
 const saved=listPositions.get(positionKey);
 if(saved){search.value=saved[0];group.value=saved[1];if(group.selectedIndex<0)group.selectedIndex=0;order.value=saved[2]}
 draw();if(saved)index.scrollTop=saved[3];
 index.onscroll=()=>{if(index.isConnected)listPositions.get(positionKey)[3]=index.scrollTop};
}
const recordNames={task:'task or project',customer:'contact',appointment:'appointment',finance:'transaction',offer:'forecast',industry:'work item',legal:'business record'};
const requiredByKind={task:['title'],customer:['name'],appointment:['title'],finance:['title','amount'],offer:['title'],industry:['recordTitle'],legal:['name'],business_tool:['title']};
function guideEntry(form,kind,editing,heading){
 const submit=form.querySelector('[type=submit]');
 const name=recordNames[kind]||'record';
 if(form.id==='record-form')$('dialog-title').textContent=(editing?'Edit ':'Add ')+name;
 submit.textContent=editing?'Save changes':'Save '+name;
 const note=document.createElement('p');
 note.className='tiny entry-destination';
 note.textContent=(state.business.name||'Current business')+' · '+heading+' · '+(state.mode==='offline'?'This browser only':'Cloud workspace');
 form.querySelector('.entry-destination')?.remove();
 form.querySelector('#dialog-fields,.bt-grid').before(note);
 const feedback=form.querySelector('.message');
 feedback.setAttribute('role','alert');
 form.oninput=()=>{feedback.textContent=''};
 for(const field of form.querySelectorAll('input,textarea,select')){
  if(requiredByKind[kind]?.includes(field.name)){
   field.required=true;
   const mark=document.createElement('small');mark.textContent=' (required)';
   field.before(mark);
  }
  if(field.type==='text'&&field.maxLength<0)field.maxLength=250;
  field.oninvalid=()=>{feedback.textContent=field.validationMessage};
 }
}
function savedNotice(saved,kind,stale){
 const d=saved.data;
 const name=d.title||d.recordTitle||d.name||'Record';
 const page=Object.keys(registers).find(k=>registers[k]===kind);
 const wrapper=document.createElement('div');wrapper.className='list-item save-receipt';
 wrapper.setAttribute('role','status');
 const line=document.createElement('span');
 line.textContent=name+' saved '+(state.mode==='offline'?'in this browser':'to the cloud')+'.';
 if(stale)line.textContent+=' Refresh to update the rest of the list.';
 wrapper.append(line);
 if(page){
  const link=document.createElement('a');link.href=pathFor(page,'record',saved.id);link.textContent='View record';wrapper.append(link);
 }
 const close=document.createElement('button');close.className='button';close.type='button';close.textContent='Dismiss';close.onclick=()=>wrapper.remove();wrapper.append(close);
 $('page-content').prepend(wrapper);
 wrapper.scrollIntoView({block:'nearest'});
}
function openRecordDialog(kind,record=null){if(!canEdit())return toast('Your role is read-only.');const config=Object.values(kinds).find(x=>x.kind===kind);if(kind==='industry')config.fields=industry().fields;state.editing={kind,record,business:state.business.id};$('dialog-title').textContent=record?'Edit record':config.title||'Add record';$('dialog-message').textContent='';$('dialog-fields').innerHTML=config.fields.map(([key,label,type='text',opts=''])=>{const val=record?.data?.[key]??'';if(type==='textarea')return `<label>${label}<textarea name="${key}" rows="3">${escapeHtml(val)}</textarea></label>`;if(type==='select')return `<label>${label}<select name="${key}">${opts.split(',').map(o=>`<option ${o===val?'selected':''}>${o}</option>`).join('')}</select></label>`;return `<label>${label}<input name="${key}" type="${type}" ${type==='number'?'min="0" step="0.01"':''} value="${escapeHtml(val)}" ${key==='amount'?'required':''}></label>`}).join('');guideEntry($('record-form'),kind,record,config.title);$('record-dialog').showModal();$('dialog-fields').querySelector('[required]')?.focus()}
function isValidDateOnly(value){if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value))return false;const date=new Date(`${value}T00:00:00.000Z`);return Number.isFinite(date.getTime())&&date.toISOString().slice(0,10)===value}
function validateRecordData(kind,fields,data){
 for(const key of requiredByKind[kind]||[]){if(String(data[key]??'').trim()==='')return `Please complete the ${fields.find(f=>f[0]===key)?.[1]||key} field.`}
 for(const [key,label,type] of fields){const value=data[key];if(value===undefined||value==='')continue;
  if(type==='number'){const n=Number(value);if(!Number.isFinite(n)||n<0)return `${label} must be a valid number that is zero or greater.`}
  if(type==='email'&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value)))return `Please enter a valid email address for ${label}.`;
  if(type==='date'&&!isValidDateOnly(String(value)))return `${label} must be a real calendar date.`;
  if(type==='textarea'&&String(value).length>5000)return `${label} must be 5,000 characters or fewer.`;
  if(type!=='textarea'&&String(value).length>250)return `${label} must be 250 characters or fewer.`;
 }
 return '';
}
// Keep a confirmed write separate from the follow-up read.
async function commitRecord(payload,record){
 const table=state.supabase.from('records');
 const query=record?table.update(payload).eq('id',record.id).eq('organization_id',payload.organization_id).eq('business_id',payload.business_id):table.insert(payload);
 const {data,error}=await query.select('*').single();
 if(error)throw error;
 if(!data?.id)throw Error('Save could not be confirmed. Check the register before retrying.');
 return data;
}
async function finishRecord(saved,record,title,kind){
 const sameBusiness=()=>state.business?.id===saved.business_id&&state.organization?.id===saved.organization_id;
 if(!sameBusiness())return;
 const originalPage=state.page,originalHash=location.hash;
 const merge=()=>{state.records=[saved,...state.records.filter(r=>r.id!==saved.id)]};
 merge();
 const {data}=saved;
 await writeAudit(record?'Updated':'Created',title,data.title||data.name||data.recordTitle||'record');
 if(!sameBusiness())return;
 let stale=false;
 try{await loadPageData()}catch(err){stale=true;console.warn('Record saved, refresh failed',err)}
 if(!sameBusiness())return;
 if(!state.records.some(r=>r.id===saved.id))stale=true;
 if(stale)merge();
 if(state.page===originalPage&&location.hash===originalHash){
  if(registers[state.page]===kind){
   const list=route[1]==='list'&&workLists(kind).find(([key])=>key===route[2]);
   const key=list&&list[2](data)?list[0]:null;
   listPositions.delete(JSON.stringify([state.user?.id,state.business.id,state.page,key]));
   if(list&&!key){
    route=[state.page];history.replaceState(null,'',pathFor(state.page));
   }
  }
  await renderPage();
  if(state.page===originalPage&&sameBusiness())savedNotice(saved,kind,stale);
 }
 toast(stale?'Saved. Other records could not be refreshed. Use Refresh to try again.':state.mode==='offline'?'Saved on this device.':'Saved to cloud.');
}

async function saveDialog(e){
 e.preventDefault();if(!state.editing||$('dialog-save').disabled)return;
 if(state.editing.business!==state.business?.id)return $('dialog-message').textContent='Business changed. Reopen the form in the correct business.';
 if(!state.organization?.id||!state.business?.id)return $('dialog-message').textContent='Select a workspace before saving.';
 if(!canEdit())return $('dialog-message').textContent='Your role is read-only.';
 const {kind,record}=state.editing,config=Object.values(kinds).find(x=>x.kind===kind);
 if(!config)return $('dialog-message').textContent='This record type is unavailable.';
 const fields=kind==='industry'?industry().fields:config.fields,data={};
 for(const [key] of fields)data[key]=$('dialog-fields').querySelector(`[name="${key}"]`)?.value?.trim()||'';
 if(kind==='offer')data.recordType='offer';if(kind==='industry')data.recordType='industry';
 const validation=validateRecordData(kind,fields,data);if(validation){
  $('dialog-message').textContent=validation;
  const key=requiredByKind[kind]?.find(k=>!data[k])||fields.find(([,label])=>validation.includes(label))?.[0];
  const input=$('record-form').elements.namedItem(key);
  if(input){input.focus();input.setCustomValidity(validation);input.reportValidity();input.oninput=()=>input.setCustomValidity('')}
  return;
 }
 const payload={organization_id:state.organization.id,business_id:state.business.id,kind:config.storageKind||kind,data,updated_at:new Date().toISOString()};
 const submit=$('record-form')?.querySelector('[type="submit"]');const idle=submit.textContent;submit.disabled=true;submit.textContent='Saving…';
 let saved;
 const editing=state.editing;
 try{saved=await commitRecord(payload,record)}
 catch(err){
  const msg=err.message||'Unable to save. Check your connection.';
  if(state.editing===editing&&$('record-dialog').open)$('dialog-message').textContent=msg;
  else toast(msg);
  return;
 }finally{submit.disabled=false;submit.textContent=idle}
 if(state.editing===editing){$('record-dialog').close();state.editing=null}
 try{await finishRecord(saved,record,config.title||kind,kind)}
 catch(err){console.error(err);toast('Saved. Refresh to see the latest records.')}
}
async function addBusinessPage(){const name=await singleField('New business page','Page name');if(!name?.trim())return;const {data,error}=await state.supabase.from('businesses').insert({organization_id:state.organization.id,name:name.trim(),industry:state.business?.industry||'other'}).select().single();if(error)return toast(error.message);state.businesses.push(data);$('business-picker').innerHTML=state.businesses.map(b=>`<option value="${b.id}">${escapeHtml(b.name)}</option>`).join('');$('business-picker').value=data.id;state.business=data;await loadPageData();renderPage();toast('Business page created.') }
async function deleteRecord(id){
 if(!canAdmin()||!confirm('Delete this record permanently?'))return;
 if(!state.organization?.id||!state.business?.id)return toast('Select a workspace before deleting records.');
 const existing=state.records.find(r=>r.id===id);if(!existing)return toast('That record is no longer in the current workspace. Refresh and try again.');
 try{const {data,error}=await state.supabase.from('records').delete().eq('id',id).eq('organization_id',state.organization.id).eq('business_id',state.business.id).select('id');if(error)throw error;if(!data?.length)throw new Error('The record was not deleted. It may have changed or your access may have expired.');await writeAudit('Deleted',existing.kind||'record',existing.data?.title||existing.data?.name||id);await loadPageData();renderPage();toast('Record deleted.')}catch(err){toast(err.message||'Could not delete this record.')}
}
async function renderAnalytics(){
 let responseCount='—',responseNote='Could not load response totals.';
 if(!state.surveys.length){responseCount=0;responseNote='No surveys created';}
 else{try{const {data,error}=await state.supabase.from('survey_responses').select('id').in('survey_id',state.surveys.map(s=>s.id));if(error)throw error;responseCount=data?.length||0;responseNote='Visible to workspace members';}catch(err){console.warn('Survey analytics unavailable:',err);}}
 state.surveyResponseCount=responseCount;
 const byKind=businessOSChartCategories(state.records).map(([k,n])=>({k,n})),max=Math.max(1,...byKind.map(x=>x.n));
 $('page-content').innerHTML=`<div class="page-heading"><div><h2>Business analytics</h2><p class="muted tiny">Counts from the selected business page. Offline data is stored in this browser only.</p></div><button class="button" id="analytics-export">Export CSV</button></div><div class="grid">${stat('Total records',state.records.length,'Across all record types')}${stat('Open surveys',state.surveys.filter(s=>normalizeStatus(s.status)==='open').length,'Accepting responses')}${stat('Survey responses',responseCount,responseNote)}${stat('Completed tasks',state.records.filter(r=>r.kind==='task'&&normalizeStatus(r.data.status)==='completed').length,'Task status')}</div><div class="card" style="margin-top:16px"><h3 class="section-title" style="margin-top:0">Records by category</h3><div class="chart-bars">${byKind.map(x=>`<div class="bar-row"><span>${x.k}</span><div class="bar-track"><div class="bar-fill" style="width:${x.n/max*100}%"></div></div><b>${x.n}</b></div>`).join('')}</div></div>`;
 $('analytics-export').onclick=()=>downloadCsv('businessos-analytics.csv',[['Category','Count'],...byKind.map(x=>[x.k,x.n])]);
}
async function renderSurveys(){
 const can=canAdmin(), surveys=Array.isArray(state.surveys)?state.surveys:[];
 const responseCount={};let responseCountsAvailable=true;
 if(surveys.length){
  try{
   const {data,error}=await state.supabase.from('survey_responses').select('survey_id').in('survey_id',surveys.map(s=>s.id));
   if(error)throw error;
   (data||[]).forEach(r=>responseCount[r.survey_id]=(responseCount[r.survey_id]||0)+1);
  }catch(err){responseCountsAvailable=false;console.warn('Survey response counts unavailable:',err);toast('Surveys loaded, but response counts could not be retrieved.');}
 }
 $('page-content').innerHTML=`<div class="page-heading"><div><h2>Surveys</h2><p class="muted tiny">${state.mode==='offline'?'Offline surveys are saved on this device only; public sharing requires Supabase online mode.':'Create surveys and share public links with respondents.'}</p></div>${can?'<button class="button primary" id="new-survey">＋ Create survey</button>':''}</div><div id="survey-editor"></div><div class="list">${surveys.map(s=>`<div class="card"><div class="page-heading" style="margin:0"><div><strong>${escapeHtml(s.title||'Untitled survey')}</strong><p class="tiny muted">${(s.questions||[]).length} questions · ${responseCountsAvailable?(responseCount[s.id]||0)+' responses':'response count unavailable'} · Created ${s.created_at?new Date(s.created_at).toLocaleDateString():'—'}</p></div><span class="pill ${s.status==='open'?'':'yellow'}">${escapeHtml(s.status||'draft')}</span></div><div class="row-actions" style="margin-top:13px">${s.status==='open'&&s.public_token?`<button class="button" data-copy="${escapeHtml(s.public_token)}">Copy public link</button>`:''}${can?`<button class="button" data-status="${escapeHtml(s.id)}" data-next="${s.status==='open'?'closed':s.status==='archived'?'draft':'open'}">${s.status==='open'?'Close':s.status==='archived'?'Restore':'Publish'}</button><button class="button" data-survey-results="${escapeHtml(s.id)}">Results</button><button class="button" data-manual="${escapeHtml(s.id)}">Add paper response</button>${s.status!=='archived'?`<button class="button" data-archive="${escapeHtml(s.id)}">Archive</button>`:''}<button class="button danger" data-survey-delete="${escapeHtml(s.id)}">Delete</button>`:''}</div></div>`).join('')||'<div class="empty card">No surveys yet. Create one to collect feedback.</div>'}</div>`;
 $('new-survey')?.addEventListener('click',createSurvey);
 $('page-content').querySelectorAll('[data-copy]').forEach(b=>b.onclick=()=>copySurveyLink(b.dataset.copy));
 $('page-content').querySelectorAll('[data-status]').forEach(b=>b.onclick=()=>changeSurveyStatus(b.dataset.status,b.dataset.next));
 $('page-content').querySelectorAll('[data-survey-results]').forEach(b=>b.onclick=()=>showSurveyResults(b.dataset.surveyResults));
 $('page-content').querySelectorAll('[data-survey-delete]').forEach(b=>b.onclick=()=>deleteSurvey(b.dataset.surveyDelete));
 $('page-content').querySelectorAll('[data-manual]').forEach(b=>b.onclick=()=>manualResponse(b.dataset.manual));
 $('page-content').querySelectorAll('[data-archive]').forEach(b=>b.onclick=()=>changeSurveyStatus(b.dataset.archive,'archived'));
}
async function createSurvey(){
 try{
  if(!canAdmin())return toast('Only workspace administrators can create surveys.');
  if(!state.supabase||!state.organization?.id||!state.business?.id)return toast('Open a business workspace before creating a survey.');
  const draft=await surveyDraft();if(!draft)return;
  const {title,questions}=draft;
  const surveyPayload={organization_id:state.organization.id,business_id:state.business.id,title:title.trim(),description:'',questions,status:'draft',public_token:makeId()+makeId()};
  const {data,error}=await state.supabase.from('surveys').insert(surveyPayload).select('*').single();
  if(error)throw error;
  await loadPageData();await renderSurveys();
  toast('Survey created. Review it, then publish when ready.');
 }catch(err){console.error('Create survey failed:',err);toast('Could not create survey: '+(err?.message||'Unknown error'));}
}
async function changeSurveyStatus(id,status){
 try{
  if(!['draft','open','closed','archived'].includes(status))return toast('Invalid survey status.');
  const survey=state.surveys.find(s=>s.id===id);if(!survey)return toast('Survey not found.');
  const patch={status,updated_at:new Date().toISOString()};
  if(status==='open'&&!survey.public_token)patch.public_token=makeId()+makeId();
  const {data,error}=await state.supabase.from('surveys').update(patch).eq('id',id).eq('organization_id',state.organization.id).eq('business_id',state.business.id).select('id').maybeSingle();
  if(error)throw error;if(!data?.id)throw new Error('This survey could not be updated in the active business. Refresh and try again.');
  await loadPageData();await renderSurveys();toast(status==='open'?'Survey published.':'Survey status updated.');
 }catch(err){console.error('Survey status update failed:',err);toast('Could not update survey: '+(err?.message||'Unknown error'));}
}
async function deleteSurvey(id){
 try{
  if(!canAdmin()||!confirm('Delete this survey and its responses?'))return;
  const survey=state.surveys.find(item=>item.id===id&&item.organization_id===state.organization.id&&item.business_id===state.business.id);
  if(!survey)throw new Error('This survey is not part of the active business. Refresh and try again.');
  const {error:responseError}=await state.supabase.from('survey_responses').delete().eq('survey_id',id);
  if(responseError)throw responseError;
  const {data,error}=await state.supabase.from('surveys').delete().eq('id',id).eq('organization_id',state.organization.id).eq('business_id',state.business.id).select('id').maybeSingle();
  if(error)throw error;if(!data?.id)throw new Error('The survey was not deleted. Its responses may already have been removed; refresh and try again.');
  await loadPageData();await renderSurveys();toast('Survey and its responses deleted.');
 }catch(err){console.error('Survey deletion failed:',err);toast('Could not delete survey: '+(err?.message||'Unknown error'));}
}
async function copySurveyLink(token){const url=new URL(location.href);url.search='?survey='+encodeURIComponent(token);url.hash='';try{await navigator.clipboard.writeText(url.href);toast('Public survey link copied.')}catch{await collectFields('Copy survey link','<label>Public link<input readonly></label>','Done',form=>{const input=form.querySelector('input');input.value=url.href;requestAnimationFrame(()=>input.select())},()=>true)}}
async function showSurveyResults(id){
 try{
  const survey=state.surveys.find(s=>s.id===id);if(!survey)return toast('Survey not found.');
  const {data,error}=await state.supabase.from('survey_responses').select('answers,submitted_at,source').eq('survey_id',id).order('submitted_at',{ascending:false});
  if(error)throw error;
  const answers=data||[];
  const win=window.open('','_blank');
  if(!win)return toast('Allow pop-ups to view the results.');
  try{win.opener=null;}catch{}
  const rows=(survey.questions||[]).map((q,i)=>`<section><h3>${escapeHtml(q.text)}</h3>${answers.map((r,n)=>`<p>${n+1}. ${escapeHtml(r.answers?.[i]??'')}</p>`).join('')||'<p>No answers yet.</p>'}</section>`).join('');
  win.document.write(`<!doctype html><title>Survey results</title><meta name="viewport" content="width=device-width"><body style="font:15px system-ui;max-width:760px;margin:35px auto;padding:0 18px;color:#203129"><h1>${escapeHtml(survey.title)}</h1><p>${answers.length} responses</p>${rows}</body>`);
  win.document.close();
 }catch(err){console.error('Survey results failed:',err);toast('Could not load survey results: '+(err?.message||'Unknown error'));}
}
async function manualResponse(id){
 try{
  const survey=state.surveys.find(s=>s.id===id&&s.organization_id===state.organization.id&&s.business_id===state.business.id);if(!survey)return toast('Survey not found in the active business.');
  const questions=Array.isArray(survey.questions)?survey.questions:[];if(!questions.length)return toast('This survey has no questions to answer.');
  const responses=await collectFields('Record response — '+survey.title,questions.map((q,i)=>{
   const label=(i+1)+'. '+q.text;
   const choices=q.type==='Rating'?['1','2','3','4','5']:q.type==='Yes / No'?['Yes','No']:q.options;
   return choices?.length?choiceField(label,choices.map(String)):'<label>'+escapeHtml(label)+'<textarea required maxlength="2000"></textarea></label>';
  }).join(''),'Save response',()=>{},form=>Array.from(form.querySelectorAll('[required]'),field=>field.value.trim()),$('survey-editor'));
  if(!responses)return;
  const answers=[];
  for(const [index,q] of questions.entries()){
   const type=String(q.type||'Short answer'),options=Array.isArray(q.options)?q.options.map(x=>String(x)):[];
   let answer=responses[index];
   if(!answer)return toast(`Question ${index+1} needs an answer. No response was saved.`);
   if(type==='Rating'&&(!/^[1-5]$/.test(answer)))return toast(`Question ${index+1} needs a whole-number rating from 1 to 5. No response was saved.`);
   if(type==='Yes / No'){const choice=answer.toLocaleLowerCase();if(!['yes','no'].includes(choice))return toast(`Question ${index+1} must be answered Yes or No. No response was saved.`);answer=choice==='yes'?'Yes':'No';}
   if(type==='Multiple choice'||type==='Dropdown'){const match=options.find(option=>option.toLocaleLowerCase()===answer.toLocaleLowerCase());if(!match)return toast(`Question ${index+1} must match one of its listed options. No response was saved.`);answer=match;}
   if(type==='Short answer'&&answer.length>2000)return toast(`Question ${index+1} is too long (maximum 2,000 characters). No response was saved.`);
   if(!['Short answer','Multiple choice','Dropdown','Rating','Yes / No'].includes(type))return toast(`Question ${index+1} has an unsupported type. No response was saved.`);
   answers.push(answer);
  }
  const {error}=await state.supabase.from('survey_responses').insert({survey_id:id,answers,source:'manual',submitted_at:new Date().toISOString()});
  if(error)throw error;
  await renderSurveys();toast('Paper response saved.');
 }catch(err){console.error('Manual survey response failed:',err);toast('Could not save response: '+(err?.message||'Unknown error'));}
}
async function renderTeam(){
 const can=canAdmin();
 $('page-content').innerHTML=`<div class="page-heading"><div><h2>Staff directory</h2><p class="muted tiny">Select a name to review access.</p></div></div>

 ${state.mode==='offline'?'<div class="notice" role="status">Team management is unavailable offline. Connect the configured Supabase project to invite people and manage secure roles.</div>':''}
 <div class="table-wrap" style="margin-top:15px"><table><thead><tr><th>Person</th><th>Account ID</th><th>Role</th><th>Joined</th>${can?'<th>Actions</th>':''}</tr></thead><tbody>${state.memberships.map(m=>`<tr><td>${pathLink(m.display_name||'Team member','Team & Access','member',m.id)}</td><td>${escapeHtml(m.user_id)}</td><td><span class="pill">${escapeHtml(m.role)}</span></td><td>${m.created_at?new Date(m.created_at).toLocaleDateString():'—'}</td>${can?`<td><button class="button" type="button" data-member-role="${m.id}">Change role</button></td>`:''}</tr>`).join('')||'<tr><td colspan="5">No people have been added yet.</td></tr>'}</tbody></table></div>
 ${can&&state.mode==='online'?`<div class="card" style="max-width:720px;margin-top:16px"><h3 style="margin-top:0">Invite a person</h3><p class="tiny muted">They receive an email invitation, create or activate their own sign-in, and join this company with the role you select.</p><form id="inner-invite-form"><div class="form-grid"><div><label for="inner-invite-name">Person’s name</label><input id="inner-invite-name" name="display_name" maxlength="100" required autocomplete="name"></div><div><label for="inner-invite-email">Their email address</label><input id="inner-invite-email" name="email" type="email" maxlength="254" required autocomplete="email"></div><div><label for="inner-invite-role">Company role</label><select id="inner-invite-role" name="role"><option>Employee</option><option>Viewer</option><option>Administrator</option></select></div></div><button class="button primary" id="inner-invite-submit" type="submit" style="margin-top:12px">Send invitation</button><p id="inner-invite-message" class="message" aria-live="polite"></p></form></div>`:''}
 <p class="tiny muted" style="margin-top:12px">Roles: Owner manages the company; Administrator manages workspace operations and team access; Employee can work with permitted records; Viewer has read-only access. Server-side database policies must enforce these permissions.</p>`;
 $('inner-invite-form')?.addEventListener('submit',sendInnerAccountInvite);
 $('page-content').querySelectorAll('[data-member-role]').forEach(b=>b.onclick=()=>changeMemberRole(b.dataset.memberRole));
}

async function loadTeamMessages(){
 if(state.mode!=='online'||!state.supabase||!state.organization?.id){
  state.teamMessages=[];
  state.teamMessagesError=null;
  return false;
 }
 if(state.teamMessagesLoading)return false;
 state.teamMessagesLoading=true;
 try{
  const {data,error}=await state.supabase.from('team_messages')
   .select('id,organization_id,sender_user_id,body,created_at')
   .eq('organization_id',state.organization.id)
   .order('created_at',{ascending:false})
   .limit(100);
  if(error)throw error;
  state.teamMessages=Array.isArray(data)?data.slice().reverse():[];
  state.teamMessagesError=null;
  return true;
 }catch(err){
  state.teamMessagesError=String(err?.message||'Team messages could not be loaded.');
  return false;
 }finally{
  state.teamMessagesLoading=false;
 }
}
function renderTeamMessages(){
 const host=$('page-content');
 if(state.mode!=='online'){
  host.innerHTML=`<div class="page-heading"><div><h2>Team Messages</h2><p class="muted tiny">All members can read this channel.</p></div></div><div class="notice">Team messaging needs an online workspace. Offline messages cannot be delivered to teammates, so nothing will be saved as if it had been sent.</div>`;
  return;
 }
 if(state.teamMessagesError){
  host.innerHTML=`<div class="page-heading"><div><h2>Team Messages</h2><p class="muted tiny">All members can read this channel.</p></div><button type="button" class="button" id="team-messages-retry">Try again</button></div><div class="notice"><strong>Team messaging is not ready yet.</strong><br>Check that the new SQL migration <code>20261223010000_add_team_messages.sql</code> has been applied and that the signed-in member has access.<p class="tiny muted" style="margin-bottom:0">Database response: ${escapeHtml(state.teamMessagesError)}</p></div>`;
  $('team-messages-retry')?.addEventListener('click',async()=>{await loadTeamMessages();renderTeamMessages()});
  return;
 }
 const names=new Map((state.memberships||[]).map(member=>[member.user_id,member.display_name||'Team member']));
 const messages=(state.teamMessages||[]).map(message=>{
  const mine=message.sender_user_id===state.user?.id;
  const sender=mine?'You':(names.get(message.sender_user_id)||'Team member');
  const date=new Date(message.created_at);
  const timestamp=Number.isNaN(date.getTime())?'':date.toLocaleString();
  const body=escapeHtml(message.body||'').replace(/\r?\n/g,'<br>');
  return `<article class="team-message${mine?' is-own':''}"><div class="team-message-meta"><strong>${escapeHtml(sender)}</strong><time datetime="${escapeHtml(message.created_at||'')}">${escapeHtml(timestamp)}</time></div><div class="team-message-body">${body}</div></article>`;
 }).join('');
 host.innerHTML=`<div class="page-heading"><div><h2>Team Messages</h2><p class="muted tiny">All members can read this channel.</p></div><button type="button" class="button" id="team-messages-refresh">Refresh</button></div>
 <div class="team-message-panel"><div class="team-message-list" id="team-message-list" aria-live="polite">${messages||'<div class="empty">No messages yet. Start the team conversation.</div>'}</div>
 <form id="team-message-form" class="team-message-compose"><label class="team-message-label" for="team-message-input">Write a message to your team</label><textarea id="team-message-input" rows="3" maxlength="4000" placeholder="Share an update, ask a question, or coordinate work…" required></textarea><div class="team-message-compose-bottom"><span class="tiny muted">Up to 4,000 characters. Avoid passwords and sensitive client details.</span><button class="button primary" id="team-message-send" type="submit">Send message</button></div><p id="team-message-status" class="message" role="status" aria-live="polite"></p></form></div>`;
 const list=$('team-message-list');
 if(list)list.scrollTop=list.scrollHeight;
 $('team-message-form')?.addEventListener('submit',sendTeamMessage);
 $('team-messages-refresh')?.addEventListener('click',async()=>{const button=$('team-messages-refresh');if(button){button.disabled=true;button.textContent='Refreshing…'}await refreshTeamMessages();const current=$('team-messages-refresh');if(current){current.disabled=false;current.textContent='Refresh'}});
}
async function sendTeamMessage(event){
 event.preventDefault();
 if(state.mode!=='online'||!state.user?.id||!state.organization?.id){toast('Sign in to an online workspace to send team messages.');return}
 const input=$('team-message-input'),button=$('team-message-send'),status=$('team-message-status');
 const body=String(input?.value||'').trim();
 if(!body){if(status)status.textContent='Write a message before sending.';return}
 if(body.length>4000){if(status)status.textContent='Messages must be 4,000 characters or fewer.';return}
 if(button){button.disabled=true;button.textContent='Sending…'}
 if(status)status.textContent='';
 try{
  const {error}=await state.supabase.from('team_messages').insert({
   organization_id:state.organization.id,
   sender_user_id:state.user.id,
   body
  });
  if(error)throw error;
  if(input)input.value='';
  await loadTeamMessages();
  renderTeamMessages();
  toast('Message sent to your team.');
 }catch(err){
  const message=String(err?.message||'The message could not be sent.');
  if(status)status.textContent='Message not sent: '+message;
 }finally{
  const currentButton=$('team-message-send');
  if(currentButton){currentButton.disabled=false;currentButton.textContent='Send message'}
 }
}
async function refreshTeamMessages(){
 const previousLatest=state.teamMessages.length?state.teamMessages[state.teamMessages.length-1].id:null;
 const input=$('team-message-input');
 const draft=input?.value||'';
 const wasFocused=!!input&&document.activeElement===input;
 const selectionStart=input?.selectionStart??draft.length;
 const selectionEnd=input?.selectionEnd??selectionStart;
 const loaded=await loadTeamMessages();
 if(!loaded){if(state.teamMessagesError)renderTeamMessages();return false}
 const latest=state.teamMessages.length?state.teamMessages[state.teamMessages.length-1].id:null;
 if(previousLatest!==latest&&$('team-message-list')){
  renderTeamMessages();
  const nextInput=$('team-message-input');
  if(nextInput){
   nextInput.value=draft;
   if(wasFocused){nextInput.focus();try{nextInput.setSelectionRange(selectionStart,selectionEnd)}catch{}}
  }
 }
 return true;
}
function startTeamMessageAutoRefresh(){
 if(window.__businessOSTeamMessageTimer)return;
 window.__businessOSTeamMessageTimer=window.setInterval(async()=>{
  if(state.page!=='Team Messages'||state.mode!=='online'||document.hidden||state.teamMessagesLoading)return;
  await refreshTeamMessages();
 },15000);
}

async function sendInnerAccountInvite(event){
 event.preventDefault();if(!canAdmin()||state.mode!=='online')return toast('Secure online administrator access is required.');
 const form=event.currentTarget,button=$('inner-invite-submit'),message=$('inner-invite-message');
 const payload={email:$('inner-invite-email').value.trim().toLowerCase(),display_name:$('inner-invite-name').value.trim(),role:$('inner-invite-role').value,organization_id:state.organization.id};
 if(!payload.email||!payload.display_name)return;button.disabled=true;button.textContent='Sending…';message.textContent='';
 try{const {data,error}=await state.supabase.functions.invoke('invite-inner-account',{body:payload});if(error)throw error;if(!data?.success)throw new Error(data?.error||'The invitation could not be sent.');message.textContent='Invitation sent. The person will use their own email and password to access this company.';form.reset();await loadPageData();renderTeam();toast('Inner Account invitation sent.');}
 catch(err){message.textContent=err.message||'Invitation failed. Confirm the Edge Function is deployed and configured.';}
 finally{const b=$('inner-invite-submit');if(b){b.disabled=false;b.textContent='Send invitation'}}
}
async function exportCloudBackup(){if(state.mode==='offline'){downloadOfflineBackup();return}const backup=await buildWorkspaceBackup();downloadJson('businessos-cloud-backup.json',backup);toast('Cloud backup downloaded. Survey responses were included and verified.')}
async function buildWorkspaceBackup(){
 if(state.mode!=='online'||!state.organization?.id||!state.business?.id)throw new Error('Connect to your online workspace first.');
 const backup={format:'BusinessOS cloud snapshot',version:1,exported_at:new Date().toISOString(),organization:state.organization,business:state.business,records:state.records||[],surveys:state.surveys||[],responses:[]};
 const surveyIds=(state.surveys||[]).map(s=>s.id).filter(Boolean);
 if(surveyIds.length){const {data,error}=await state.supabase.from('survey_responses').select('*').in('survey_id',surveyIds);if(error)throw error;backup.responses=data||[];}
 return backup;
}
async function createCloudSnapshot(){
 if(state.mode!=='online'||!canAdmin())throw new Error('Only an online Owner or Administrator can save cloud snapshots.');
 const button=$('cloud-backup-create'),message=$('cloud-backup-message');if(button){button.disabled=true;button.textContent='Saving snapshot…'}if(message)message.textContent='';
 let uploadedPath=null;
 try{
  const backup=await buildWorkspaceBackup();
  const label=`Workspace backup · ${new Date().toLocaleString()}`;
  const fileName=`${new Date().toISOString().replace(/[:.]/g,'-')}-${crypto.randomUUID()}.json`;
  uploadedPath=`${state.organization.id}/${state.business.id}/${fileName}`;
  const file=new Blob([JSON.stringify(backup)],{type:'application/json'});
  const {error:uploadError}=await state.supabase.storage.from(BUSINESSOS_BACKUP_BUCKET).upload(uploadedPath,file,{contentType:'application/json',upsert:false});
  if(uploadError)throw uploadError;
  try{
   const {data,error}=await state.supabase.from('businessos_cloud_backups').insert({organization_id:state.organization.id,business_id:state.business.id,backup_label:label,backup_json:backup,storage_path:uploadedPath}).select('id').single();
   if(error)throw error;
   if(message)message.textContent='Cloud snapshot saved to private Supabase Storage.';
   toast('Cloud snapshot saved.');await loadCloudSnapshots();return data;
  }catch(error){
   const {error:cleanupError}=await state.supabase.storage.from(BUSINESSOS_BACKUP_BUCKET).remove([uploadedPath]);
   if(cleanupError)console.warn('The uploaded snapshot could not be cleaned up after its database entry failed:',cleanupError.message);
   throw error;
  }
 }catch(err){if(message)message.textContent='Cloud snapshot could not be saved: '+(err.message||String(err));throw err;}
 finally{if(button){button.disabled=!(state.mode==='online'&&canAdmin());button.textContent='Save cloud snapshot'}}
}
async function loadCloudSnapshots(){
 const host=$('cloud-backups-list');if(!host)return;
 if(state.mode!=='online'||!canAdmin()){host.innerHTML='<p class="tiny muted">Cloud snapshots require online mode and Owner/Administrator access.</p>';return;}
 host.innerHTML='<p class="tiny muted">Loading saved snapshots…</p>';
 const {data,error}=await state.supabase.from('businessos_cloud_backups').select('id,backup_label,created_at').eq('organization_id',state.organization.id).order('created_at',{ascending:false}).limit(25);
 if(error){host.innerHTML=`<p class="message">Could not load cloud snapshots: ${escapeHtml(error.message)}</p>`;return;}
 if(!data?.length){host.innerHTML='<p class="tiny muted">No cloud snapshots saved yet. Create one to keep a dated copy in your cloud workspace.</p>';return;}
 host.innerHTML=data.map(item=>`<div class="list-item" style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap"><div><strong>${escapeHtml(item.backup_label||'Workspace backup')}</strong><p class="tiny muted">${new Date(item.created_at).toLocaleString()}</p></div><button type="button" class="button" data-cloud-backup-download="${escapeHtml(item.id)}">Download JSON</button></div>`).join('');
 host.querySelectorAll('[data-cloud-backup-download]').forEach(button=>button.addEventListener('click',()=>downloadCloudSnapshot(button.dataset.cloudBackupDownload)));
}
async function downloadCloudSnapshot(id){
 if(state.mode!=='online'||!canAdmin())throw new Error('You do not have permission to download cloud snapshots.');
 const {data,error}=await state.supabase.from('businessos_cloud_backups').select('business_id,backup_label,backup_json,storage_path,created_at').eq('id',id).eq('organization_id',state.organization.id).single();if(error)throw error;
 const safeDate=new Date(data.created_at).toISOString().replace(/[:.]/g,'-');
 let backup=data.backup_json;
 if(data.storage_path){
  const expectedPrefix=`${state.organization.id}/${data.business_id}/`;
  if(!data.storage_path.startsWith(expectedPrefix))throw new Error('This snapshot file is outside the active workspace path.');
  const {data:file,error:downloadError}=await state.supabase.storage.from(BUSINESSOS_BACKUP_BUCKET).download(data.storage_path);
  if(downloadError)throw downloadError;
  try{backup=JSON.parse(await file.text())}catch{throw new Error('The stored snapshot file is not valid JSON.')}
  if(!backup||backup.format!=='BusinessOS cloud snapshot'||backup.version!==1)throw new Error('The stored file is not a supported BusinessOS cloud snapshot.');
 }
 downloadJson(`businessos-cloud-snapshot-${safeDate}.json`,backup);toast('Cloud snapshot downloaded.');
}
async function restoreOfflineBackup(){
 const file=$('offline-backup-file').files[0];if(!file)return toast('Choose a BusinessOS offline backup file first.');
 if(file.size>50*1024*1024)return toast('This backup is larger than the 50 MB restore limit.');
 if(!confirm('Replace this browser’s current offline data with the selected backup? Download a backup first if you want to keep the current data.'))return;
 try{
  const parsed=JSON.parse(await file.text());
  if(parsed.format!=='BusinessOS offline backup'||parsed.version!==1||!parsed.store||typeof parsed.store!=='object'||Array.isArray(parsed.store))throw Error('This file is not a supported BusinessOS offline backup.');
  const collections=['users','organizations','businesses','memberships','records','surveys','survey_responses'];
  for(const key of collections){if(!Array.isArray(parsed.store[key]))throw Error(`The backup is missing a valid ${key} collection.`);if(parsed.store[key].some(row=>!row||typeof row!=='object'||Array.isArray(row)))throw Error(`The ${key} collection contains an invalid item.`)}
  const sessionId=parsed.store.sessionUserId??null;
  if(sessionId!==null&&typeof sessionId!=='string')throw Error('The backup contains an invalid session reference.');
  if(sessionId&&!parsed.store.users.some(user=>user.id===sessionId))throw Error('The backup session does not match any saved user.');
  const previous=offlineStore;
  const next={...freshOfflineStore(),...Object.fromEntries(collections.map(key=>[key,parsed.store[key]])),sessionUserId:sessionId};
  offlineStore=next;
  if(!persistOfflineStore()){offlineStore=previous;throw Error('The backup could not be saved. Your previous local data is still in place.')}
  alert('Backup restored and verified. BusinessOS will reload.');location.reload();
 }catch(err){toast('Restore failed: '+(err.message||'The backup could not be restored.'))}
}
async function importLegacyBackup(){if(!canAdmin())return toast('Only administrators can import.');const file=$('legacy-file').files[0];if(!file)return toast('Choose a BusinessOS 2.0 JSON backup first.');try{const old=JSON.parse(await file.text());if(!Array.isArray(old.businesses))throw Error('This does not look like a BusinessOS 2.0 backup.');const legacyBiz=old.businesses[0];const map={projects:'task',tasks:'task',customers:'customer',appointments:'appointment',legal:'legal'};const inserts=[];for(const [table,kind] of Object.entries(map)){for(const item of (old[table]||[])){if(item.businessId&&item.businessId!==legacyBiz?.id)continue;const data={...item};delete data.id;delete data.businessId;delete data.accountId;if(table==='projects')data.type='Project';if(table==='tasks')data.type='Task';inserts.push({organization_id:state.organization.id,business_id:state.business.id,kind,data})}}if(inserts.length){const {error}=await state.supabase.from('records').insert(inserts);if(error)throw error}for(const s of old.surveys||[]){if(s.businessId&&s.businessId!==legacyBiz?.id)continue;const {data:created,error}=await state.supabase.from('surveys').insert({organization_id:state.organization.id,business_id:state.business.id,title:s.title||'Imported survey',questions:Array.isArray(s.questions)?s.questions:[],status:['draft','open','closed','archived'].includes(s.status)?s.status:'draft'}).select('id').single();if(error)throw error;const oldResponses=(old.responses||[]).filter(r=>r.surveyId===s.id).map(r=>({survey_id:created.id,answers:Array.isArray(r.answers)?r.answers:[],source:'manual',submitted_at:r.submitted||new Date().toISOString()}));if(oldResponses.length){const {error:responseError}=await state.supabase.from('survey_responses').insert(oldResponses);if(responseError)throw responseError}}await loadPageData();renderPage();toast(`Imported ${inserts.length} records and ${old.surveys?.length||0} surveys. Review the results.`)}catch(err){toast('Import failed: '+err.message)}}
function downloadJson(name,obj){const blob=new Blob([JSON.stringify(obj,null,2)],{type:'application/json'});downloadBlob(name,blob)}
function csvCell(value){let text=String(value??'');const numeric=(typeof value==='number')||(typeof value==='string'&&text.trim()!==''&&Number.isFinite(Number(text.trim())));if(!numeric&&/^\s*[=+@\-]/.test(text))text="'"+text;return '"'+text.replace(/"/g,'""')+'"'}
function downloadCsv(name,rows){const csv=rows.map(r=>r.map(csvCell).join(',')).join('\r\n');downloadBlob(name,new Blob([csv],{type:'text/csv;charset=utf-8'}))}
function downloadBlob(name,blob){const a=document.createElement('a'),url=URL.createObjectURL(blob);a.href=url;a.download=name;a.style.display='none';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000)}
function bindGoto(){document.querySelectorAll('#page-content [data-goto]').forEach(el=>el.addEventListener('click',e=>{const target=e.currentTarget.dataset.goto;document.querySelector(`#main-nav [data-page="${CSS.escape(target)}"]`)?.click()}))}

async function changeMemberRole(id){if(!canAdmin()||state.mode!=='online')return;const member=state.memberships.find(m=>m.id===id);if(!member)return;if(member.role==='Owner'&&role()!=='Owner')return toast('Only the Owner can change the Owner membership.');const next=await singleField('Change member role','New role',['Administrator','Employee','Viewer'],member.role);if(next===null)return;if(!['Administrator','Employee','Viewer'].includes(next))return toast('Choose Administrator, Employee, or Viewer. Ownership transfer is not enabled yet.');try{const {data,error}=await state.supabase.functions.invoke('manage-inner-account',{body:{action:'change_role',membership_id:id,role:next}});if(error)throw error;if(!data?.success)throw new Error(data?.error||'Role update failed.');await loadPageData();renderPage();toast('Role updated.')}catch(err){toast(err.message||'Role update failed. Deploy the secure manage-inner-account function first.')}}
async function addExistingMember(){return toast('Use the secure email invitation form to add a person.');}
function renderPriceComparison(){
 const fields=['Unit cost ($)','Price A ($)','Units at A','Price B ($)','Units at B'];
 $('page-content').innerHTML=`<section class="price-comparison">
 <h2>Compare selling prices</h2>
 <p>Compare what’s left after unit costs, before fixed costs and taxes.</p>
 <form id="price-options">
 ${fields.map((label,i)=>`<label>${label}<input required type="number" min="0" max="${i===2||i===4?100000:1000000}" step="${i===2||i===4?1:0.01}" value="${[20,30,100,35,80][i]}"></label>`).join('')}
 <button class="button primary" type="submit">Compare</button>
 <output aria-live="polite"></output>
 <label>Report heading<input maxlength="80" name="brand" value="${escapeHtml(state.business?.name||'My business')}"></label>
 <button class="button" type="submit" name="printReport">Print or save PDF</button>
 </form></section>`;
 const form=$('price-options');
 const output=form.querySelector('output');
 form.oninput=()=>{output.textContent=''};
 form.onsubmit=e=>{
  e.preventDefault();
  const [cost,a,n,b,m]=Array.from(form.querySelectorAll('input[type=number]'),(el,i)=>
   Math.round(el.valueAsNumber*(i===2||i===4?1:100)));
  output.textContent='Option A · '+moneyFmt((a-cost)*n/100)+' / Option B · '+moneyFmt((b-cost)*m/100);
  if(e.submitter?.name!=='printReport')return;
  const report=document.createElement('article');
  report.id='price-print';
  for(const line of [form.elements.brand.value.trim()||'Pricing comparison',new Date().toLocaleDateString(),'Unit cost '+moneyFmt(cost/100),'A · '+n+' units at '+moneyFmt(a/100),'B · '+m+' units at '+moneyFmt(b/100),output.textContent,'Estimated contribution before fixed costs and taxes.']){
   const part=document.createElement(report.children.length?'p':'h1');
   part.textContent=line;
   report.append(part);
  }
  document.body.append(report);
  try{window.print()}finally{report.remove()}
 };
}
function renderSettings(){
 const current=state.business?.job_type||'private';
 const options=Object.entries(JOB_PROFILES).map(([key,p])=>[key,p.label,p.type]);
 const optionsMarkup=workspaceOptionsMarkup(current);
 $('page-content').innerHTML=`
 <div class="page-heading"><div><h2>Settings & backups</h2><p class="muted tiny">Manage your workspace profile, protect your data, and move backups between devices.</p></div></div>
  <div class="card" style="max-width:760px"><h3 style="margin-top:0">Workspace type</h3><label for="job-change">Choose a setup for your work</label><select id="job-change">${optionsMarkup}</select><p class="tiny muted">You can change this later. Existing records are kept.</p><button type="button" class="button primary" id="job-change-save">Apply workspace type</button><p id="job-change-message" class="message" aria-live="polite"></p></div>
 <div class="two-col" style="margin-top:14px">
  <div class="card"><h3 style="margin-top:0">Download backup</h3><p class="tiny muted">Export a portable JSON copy of your current workspace. In offline mode, this includes the browser-local store.</p><button type="button" class="button primary" id="backup-export">Download JSON backup</button></div>
  <div class="card"><h3 style="margin-top:0">Cloud backup snapshots</h3><p class="tiny muted">Save a dated copy of this workspace in your Supabase project. Cloud snapshots are available to authorized workspace Owners and Administrators. Keep a separate downloaded copy too.</p><button type="button" class="button primary" id="cloud-backup-create" ${state.mode==='online'&&canAdmin()?'':'disabled'}>Save cloud snapshot</button><button type="button" class="button" id="cloud-backup-refresh" style="margin-left:8px" ${state.mode==='online'&&canAdmin()?'':'disabled'}>Refresh snapshots</button><div id="cloud-backups-list" class="list" style="margin-top:12px"><p class="tiny muted">${state.mode==='online'&&canAdmin()?'Loading saved snapshots…':'Cloud snapshots require online mode and Owner/Administrator access.'}</p></div><p id="cloud-backup-message" class="message" aria-live="polite"></p></div>
  <div class="card"><h3 style="margin-top:0">Restore offline backup</h3><p class="tiny muted">Restore a BusinessOS offline backup into this browser. This replaces the current offline data.</p><input id="offline-backup-file" type="file" accept="application/json,.json"><button type="button" class="button" id="offline-restore" style="margin-top:10px">Restore offline backup</button></div>
  <div class="card"><h3 style="margin-top:0">Import older backup</h3><p class="tiny muted">Import a BusinessOS 2.0 JSON backup into this workspace. Review the imported records afterwards.</p><input id="legacy-file" type="file" accept="application/json,.json"><button type="button" class="button" id="legacy-import" style="margin-top:10px">Import 2.0 JSON</button></div>
  <div class="card"><h3 style="margin-top:0">Data location</h3><p class="tiny muted">${state.mode==='offline'?'Offline data is saved only in this browser on this device. It does not sync automatically.':'Cloud data is stored in your configured Supabase project and access is controlled by database policies.'}</p><div class="pill">${state.mode==='offline'?'Offline / this device':'Online / cloud'}</div></div>
 </div>
 <div class="notice" style="margin-top:16px"><b>Important:</b> Keep backups in a safe place. Never put a Supabase service-role key in this HTML file. Offline accounts and local role checks are not a substitute for secure cloud authentication.</div>`;
 $('job-change').value=current;
 $('job-change-save').onclick=async()=>{
  if(!canAdmin())return toast('Only an Owner or Administrator can change workspace type.');
  const next=$('job-change').value,button=$('job-change-save');button.disabled=true;button.textContent='Applying…';
  try{
   if(state.mode==='online'){const {error}=await state.supabase.from('businesses').update({job_type:next}).eq('id',state.business.id);if(error)throw error;}
   else{const b=offlineStore.businesses.find(x=>x.id===state.business.id);if(b)b.job_type=next;state.business.job_type=next;persistOfflineStore();}
   state.business.job_type=next;applyJobProfile();$('job-change-message').textContent='Workspace type updated. Your existing records were kept.';toast('Workspace type updated.');
   state.page='Overview';document.querySelector('#main-nav [data-page="Overview"]')?.click();
  }catch(e){$('job-change-message').textContent='Could not update workspace: '+(e.message||String(e));}
  finally{button.disabled=false;button.textContent='Apply workspace type';}
 };
 $('backup-export').onclick=()=>Promise.resolve(exportCloudBackup()).catch(showError);
 $('cloud-backup-create')?.addEventListener('click',()=>Promise.resolve(createCloudSnapshot()).catch(showError));
 $('cloud-backup-refresh')?.addEventListener('click',()=>Promise.resolve(loadCloudSnapshots()).catch(showError));
 if(state.mode==='online'&&canAdmin())loadCloudSnapshots().catch(showError);
 $('offline-restore').onclick=()=>Promise.resolve(restoreOfflineBackup()).catch(showError);
 $('legacy-import').onclick=()=>Promise.resolve(importLegacyBackup()).catch(showError);
}

async function renderPublicSurvey(token){showView('public-survey');const root=$('public-survey');root.classList.remove('hidden');root.innerHTML='<div class="public-card"><p>Loading survey…</p></div>';if(!state.supabase)state.supabase=makeOfflineAdapter();const {data,error}=await state.supabase.rpc('get_public_survey',{p_token:token});if(error||!data){root.innerHTML='<div class="public-card"><h1>Survey unavailable</h1><p>This survey is not available in this browser. Offline surveys only work on the device where they were created; public sharing requires Supabase online mode.</p></div>';return}const s=data;root.innerHTML=`<div class="public-card"><div class="brand"><img class="brand-logo" src="data:image/webp;base64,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" alt="BusinessOS logo">BusinessOS</div><span class="pill">PUBLIC SURVEY</span><h1>${escapeHtml(s.title)}</h1><p class="muted">${escapeHtml(s.description||'Please answer the questions below.')}</p><form id="public-form">${(s.questions||[]).map((q,i)=>`<div class="public-question"><label>${i+1}. ${escapeHtml(q.text)}${q.type==='Short answer'?`<textarea name="q${i}" required></textarea>`:q.type==='Rating'?`<select name="q${i}" required><option value="">Choose rating</option>${[1,2,3,4,5].map(n=>`<option value="${n}">${n}</option>`).join('')}</select>`:q.type==='Yes / No'?`<select name="q${i}" required><option value="">Choose</option><option>Yes</option><option>No</option></select>`:q.type==='Dropdown'?`<select name="q${i}" required><option value="">Choose</option>${(q.options||[]).map(o=>`<option>${escapeHtml(o)}</option>`).join('')}</select>`:(q.options||[]).map(o=>`<span class="choice"><input type="radio" name="q${i}" value="${escapeHtml(o)}" required>${escapeHtml(o)}</span>`).join('')}</label></div>`).join('')}<button class="button primary full" style="margin-top:18px">Submit response</button></form><p id="public-message" class="message" aria-live="polite"></p></div>`;
  $('public-form').onsubmit=async e=>{e.preventDefault();const form=e.currentTarget;const submit=form.querySelector('button[type="submit"],button:not([type])');if(submit)submit.disabled=true;try{const answers=(s.questions||[]).map((q,i)=>{const selected=form.querySelector(`[name="q${i}"]:checked`);return selected?.value??form.elements[`q${i}`]?.value??''});if(answers.some(a=>!String(a).trim())){setMessage('public-message','Please answer every question.');if(submit)submit.disabled=false;return}if(typeof state.supabase?.rpc!=='function')throw new Error('Survey submission service is unavailable.');const {error}=await state.supabase.rpc('submit_public_survey',{p_token:token,p_answers:answers});if(error)throw error;form.innerHTML='<div class="notice"><b>Thank you!</b><br>Your response has been recorded.</div>';}catch(err){setMessage('public-message',err?.message||'Your response could not be submitted. Please try again.');if(submit)submit.disabled=false;}};
}

window.addEventListener('error', (event) => {
  console.error('BusinessOS runtime error:', event.error || event.message);
  const message = $('auth-message') || $('toast');
  if (message) {
    message.textContent = 'BusinessOS encountered a script error: ' + (event.message || 'Unknown error') + '. Please reload the page.';
    message.classList.remove('hidden');
  }
});
window.addEventListener('unhandledrejection', (event) => {
  console.error('BusinessOS async error:', event.reason);
  const message = $('toast');
  if (message) { message.textContent = 'Action failed: ' + (event.reason?.message || String(event.reason)); message.classList.remove('hidden'); }
});


// Global interaction diagnostics: surface failed controls instead of silently appearing unresponsive.
// Existing per-control handlers remain responsible for each action.
(function installInteractionFeedback(){
  document.addEventListener('click', event => {
    const control = event.target.closest('button, [role="button"]');
    if (!control || control.disabled) return;
    control.dataset.lastActivatedAt = String(Date.now());
  }, true);
  document.addEventListener('submit', event => {
    const form = event.target;
    if (!(form instanceof HTMLFormElement)) return;
    form.dataset.lastSubmittedAt = String(Date.now());
  }, true);
})();

// Sidebar and Luna controls are delegated at document level so they continue
// working after the app re-renders sections of the page.
(function installReliableControls(){
 const app=document.getElementById('app-view');
 const toggle=document.getElementById('sidebar-toggle');
 document.querySelectorAll('#main-nav [data-page]').forEach(button=>{const words=button.dataset.page.split(/\s+|&/).filter(Boolean);button.dataset.short=words.map(w=>w[0]).join('').slice(0,2).toUpperCase();button.title=button.dataset.page});
 toggle?.addEventListener('click',()=>{
   app.classList.toggle('sidebar-collapsed');
   const collapsed=app.classList.contains('sidebar-collapsed');
   if(collapsed){$('page-find').value='';$('page-find').dispatchEvent(new Event('input'))}
   toggle.textContent=collapsed?'›':'‹';
   toggle.setAttribute('aria-label',collapsed?'Expand menu':'Collapse menu');
   toggle.title=collapsed?'Expand menu':'Collapse menu';
   try{localStorage.setItem('businessos_sidebar_collapsed',collapsed?'1':'0')}catch{}
 });
 try{if(localStorage.getItem('businessos_sidebar_collapsed')==='1'){app.classList.add('sidebar-collapsed');toggle.textContent='›';toggle.setAttribute('aria-label','Expand menu')}}catch{}
 document.getElementById('luna-launch')?.addEventListener('click',()=>{document.getElementById('luna-panel').classList.remove('hidden');document.getElementById('luna-input').focus()});
 document.getElementById('luna-close')?.addEventListener('click',()=>document.getElementById('luna-panel').classList.add('hidden'));
 const messages=document.getElementById('luna-messages');
 function addLunaMessage(text,who='luna'){const el=document.createElement('div');el.className='luna-message'+(who==='user'?' user':'');el.textContent=text;messages.appendChild(el);messages.scrollTop=messages.scrollHeight}
 function localLunaReply(question){
   const q=question.toLowerCase();
   if(/revenue|profit|price|buyer|sell|sales|forecast/.test(q))return 'For a simple sales forecast, multiply the selling price by the estimated number of buyers. Estimated gross profit is (selling price − direct cost per sale) × estimated buyers. Actual profit should use recorded revenue minus recorded expenses. These are estimates until real transactions are entered.';
   if(/industry|dashboard|workspace/.test(q))return 'Your workspace type is ' + (jobProfile().label) + '. It changes the dashboard, navigation labels, operational record forms, and metrics. You can change it in Settings.';
   if(/survey/.test(q))return 'Open Surveys to create a questionnaire, add questions, publish it, and review responses. Public survey links need the online database to share responses across devices.';
   if(/offline|backup|internet/.test(q))return 'Offline mode saves data in this browser only. Open Settings and download a JSON backup regularly. Offline data is not automatically synchronized with cloud data.';
   if(/task|project|customer|appointment/.test(q))return 'Use the matching item in the left menu. Add a record, fill in its fields, and save it. If a save fails, check the status message at the top of the page.';
   return 'I can help with BusinessOS navigation, industry workspaces, revenue forecasts, profit calculations, surveys, and backups. For advanced questions, connect a model-powered Luna service through a secure backend; this preview is not connected to ChatGPT.';
 }
 document.getElementById('luna-form')?.addEventListener('submit',async e=>{
   e.preventDefault();const input=document.getElementById('luna-input');const question=input.value.trim();if(!question)return;
   addLunaMessage(question,'user');input.value='';
   const endpoint=window.BUSINESSOS_LUNA_ENDPOINT||'';
   if(endpoint){
     try{const response=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({message:question,context:{industry:state.business?.industry||null,page:state.page||null}})});if(!response.ok)throw new Error('Luna service returned '+response.status);const data=await response.json();addLunaMessage(data.reply||data.message||'Luna returned an empty response.')}
     catch(err){addLunaMessage('I could not reach the Luna service. '+err.message+' I can still answer basic BusinessOS questions locally.');addLunaMessage(localLunaReply(question))}
   }else{addLunaMessage(localLunaReply(question))}
 });
 // Capture navigation clicks early and route them through the same renderer.
 document.addEventListener('click',e=>{
   const goto=e.target.closest('[data-goto]');
   if(goto){e.preventDefault();const target=goto.dataset.goto;const navButton=document.querySelector(`#main-nav [data-page="${CSS.escape(target)}"]`);if(navButton)navButton.click()}
 },true);
})();

init().catch(showError);
startTeamMessageAutoRefresh();


/* BusinessOS 3.7 notice system: explain errors and correctable input issues. */
(function installBusinessOSNotices(){
  if(window.__businessOSNoticesInstalled)return;
  window.__businessOSNoticesInstalled=true;
  const host=document.createElement('div');
  host.id='businessos-notice-host';host.setAttribute('aria-live','polite');host.setAttribute('aria-relevant','additions');
  document.body.appendChild(host);
  function notice(title,detail,kind='warning'){
    const item=document.createElement('section');item.className='businessos-notice';item.dataset.kind=kind;item.setAttribute('role',kind==='error'?'alert':'status');
    const content=document.createElement('div');const heading=document.createElement('strong');heading.textContent=title;const body=document.createElement('p');body.textContent=detail||'Please try again.';content.append(heading,body);
    const close=document.createElement('button');close.type='button';close.setAttribute('aria-label','Dismiss notice');close.textContent='×';close.addEventListener('click',()=>item.remove());item.append(content,close);host.appendChild(item);
    window.setTimeout(()=>item.remove(),9000);
  }
  window.BusinessOSNotice=notice;
  window.addEventListener('error',event=>{
    const detail=event.message||'An unexpected script error occurred.';
    notice('Something went wrong',detail+' Try the action again. If it repeats, reload BusinessOS and report this message.','error');
  });
  window.addEventListener('unhandledrejection',event=>{
    const reason=event.reason;const detail=reason&&reason.message?reason.message:String(reason||'An unexpected request failed.');
    notice('Action could not be completed',detail+' Check your connection and try again.','error');
  });
  document.addEventListener('invalid',event=>{
    const field=event.target;if(!(field instanceof HTMLElement))return;
    let detail='Please check the highlighted field.';
    if(field.validity?.valueMissing)detail='This field is required. Please enter a value.';
    else if(field.validity?.typeMismatch)detail='Please enter a value in the correct format.';
    else if(field.validity?.patternMismatch)detail='The value does not match the required format.';
    else if(field.validity?.tooShort)detail='Please enter a longer value.';
    else if(field.validity?.rangeUnderflow||field.validity?.rangeOverflow)detail='Please enter a value within the allowed range.';
    notice('Please check your entry',detail,'warning');
  },true);
  document.addEventListener('submit',event=>{
    const form=event.target;if(!(form instanceof HTMLFormElement))return;
    // Multi-step forms contain required controls in hidden stages. Only validate
    // fields the user can currently see; their own submit handler validates the
    // complete workflow and business rules for the active step.
    const visibleRequired=Array.from(form.querySelectorAll('input,select,textarea')).filter(field=>{
      if(!field.required||field.disabled)return false;
      if(field.closest('.hidden,[hidden],[aria-hidden="true"]'))return false;
      return field.getClientRects().length>0;
    });
    const invalidField=visibleRequired.find(field=>!field.checkValidity());
    if(invalidField){
      event.preventDefault();event.stopPropagation();
      notice('Some information is missing or invalid','Review the highlighted fields, correct them, and submit again.','warning');
      invalidField.focus();
    }
  },true);
})();

// Cache the app shell for repeat visits and basic offline startup (HTTPS/localhost required).
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
  window.addEventListener('load', () => navigator.serviceWorker.register('./businessos-sw.js').catch(err => console.warn('Offline app shell could not be registered:', err)));
}


/* BusinessOS Update 3 — additive Business Tools suite.
   Uses the existing tenant-scoped records table and existing RLS policies.
   Existing pages, records, and workflows remain unchanged. */
const BUSINESS_TOOL_DEFS = {
 operations:{label:'Operations Manager',desc:'Assign work, track due dates, and see what is blocked.',fields:[['title','Task / operation','text'],['owner','Assigned to','text'],['priority','Priority','select','Low,Medium,High,Critical'],['status','Status','select','Not started,In progress,Blocked,Completed'],['dueDate','Due date','date'],['notes','Details','textarea']]},
 inventory:{label:'Inventory & Assets',desc:'Track stock, reorder thresholds, suppliers, and inventory value.',fields:[['title','Item name','text'],['sku','SKU / item code','text'],['quantity','Quantity on hand','number'],['reorderAt','Reorder threshold','number'],['unitCost','Unit cost (USD)','number'],['supplier','Supplier','text'],['status','Status','select','In stock,Low stock,On order,Discontinued'],['notes','Notes','textarea']]},
 risk:{label:'Risk Management',desc:'Document risks, assess likelihood and impact, and assign mitigation.',fields:[['title','Risk','text'],['category','Category','select','Financial,Operational,Legal,Security,Reputation,Other'],['likelihood','Likelihood (1–5)','number'],['impact','Impact (1–5)','number'],['owner','Risk owner','text'],['mitigation','Mitigation plan','textarea'],['status','Status','select','Open,Mitigating,Accepted,Resolved']]},
 crm:{label:'CRM & Sales',desc:'Keep customer relationships, requests, and follow-ups organized.',fields:[['title','Customer / organization','text'],['contact','Contact person','text'],['email','Email','email'],['stage','Relationship stage','select','Lead,Prospect,Active,At risk,Inactive,Partner'],['lastContact','Last contact date','date'],['followUp','Next follow-up','date'],['notes','Interaction notes','textarea']]},
 workforce:{label:'Human Resources & Workforce',desc:'Coordinate team responsibilities, departments, and work schedules.',fields:[['title','Team member / role','text'],['department','Department','text'],['responsibility','Responsibilities','textarea'],['manager','Manager','text'],['schedule','Schedule','text'],['status','Status','select','Active,On leave,Contractor,Inactive']]},
 documents:{label:'Document Center',desc:'Create an organized index of important files and their review dates. Do not store confidential files in notes.',fields:[['title','Document name','text'],['category','Document type','select','Contract,Policy,Report,Receipt,License,Procedure,Other'],['reference','File link / reference','text'],['owner','Document owner','text'],['reviewDate','Review / expiry date','date'],['status','Status','select','Draft,Current,Needs review,Expired,Archived'],['notes','Description (no sensitive contents)','textarea']]},
 decisions:{label:'Decision Simulator',desc:'Compare options using estimated benefits, costs, risks, and assumptions.',fields:[['title','Decision / scenario','text'],['optionA','Option A','text'],['optionACost','Option A estimated cost (USD)','number'],['optionABenefit','Option A estimated benefit (USD)','number'],['optionB','Option B','text'],['optionBCost','Option B estimated cost (USD)','number'],['optionBBenefit','Option B estimated benefit (USD)','number'],['assumptions','Assumptions and risks','textarea']]},
 performance:{label:'Business Performance Scorecard',desc:'Track KPIs, compare targets with actual results, review reporting periods, and measure progress.',fields:[['title','Metric / KPI','text'],['target','Target','number'],['actual','Actual result','number'],['unit','Unit (%, $, units, etc.)','text'],['period','Reporting period','text'],['owner','Metric owner','text'],['notes','Context','textarea']]},
 automation:{label:'Workflow Automation Builder',desc:'Build and review repeatable trigger-condition-action rules. Rules are saved for review; automatic execution requires a separately configured trusted server workflow.',fields:[['title','Workflow name','text'],['trigger','When / trigger','text'],['condition','Condition','textarea'],['action','Then / action','textarea'],['owner','Workflow owner','text'],['status','Status','select','Draft,Enabled (manual),Paused,Retired']]},
 cashflow:{label:'Cash Flow Predictor',desc:'Model an expected period using your entered opening cash, expected inflows, and expected outflows. Forecasts are estimates, not accounting advice.',fields:[['title','Forecast name','text'],['startingCash','Opening cash balance (USD)','number'],['expectedInflow','Expected cash inflows (USD)','number'],['expectedOutflow','Expected cash outflows (USD)','number'],['periodEnd','Forecast period end','date'],['assumptions','Assumptions and uncertainty','textarea']]},
 workload:{label:'Employee Workload Manager',desc:'Compare assigned hours with each person’s stated capacity to identify possible workload imbalances.',fields:[['title','Team member','text'],['department','Department','text'],['assignedHours','Assigned hours this period','number'],['capacityHours','Available capacity hours','number'],['status','Work status','select','Available,At capacity,Over capacity,On leave'],['notes','Assignments and context','textarea']]},
 market:{label:'Market Intelligence Center',desc:'Record competitor observations, market changes, sources, and your organization’s response. No external market facts are invented.',fields:[['title','Competitor / market observation','text'],['category','Observation type','select','Competitor,Customer trend,Pricing,Industry change,Opportunity,Other'],['source','Source / evidence reference','text'],['observedDate','Observed date','date'],['impact','Potential impact','select','Low,Medium,High,Unknown'],['response','Planned response','textarea'],['status','Status','select','New,Reviewing,Action planned,Closed']]},
 invoices:{label:'Invoice & Payment Manager',desc:'Track invoice amounts, due dates, payment status, and outstanding balances. This does not process or collect payments.',fields:[['title','Invoice / customer name','text'],['invoiceNumber','Invoice number','text'],['client','Customer / organization','text'],['amount','Invoice amount (USD)','number'],['issueDate','Issue date','date'],['dueDate','Due date','date'],['status','Payment status','select','Draft,Sent,Partially paid,Paid,Overdue,Cancelled'],['paidAmount','Amount paid (USD)','number'],['notes','Payment reference and notes','textarea']]},
 projects:{label:'Advanced Project Management',desc:'Coordinate project phases, budgets, dependencies, milestones, owners, and delivery risks.',fields:[['title','Project name','text'],['owner','Project owner','text'],['phase','Phase','select','Discovery,Planning,Execution,Review,Launch,Completed'],['status','Status','select','Not started,In progress,Blocked,At risk,Completed'],['budget','Approved budget (USD)','number'],['spent','Amount spent (USD)','number'],['startDate','Start date','date'],['dueDate','Target completion date','date'],['dependency','Dependencies','textarea'],['milestone','Next milestone','text'],['risk','Delivery risk','select','Low,Medium,High'],['notes','Project notes','textarea']]},
 strategy:{label:'Strategy Lab',desc:'Build constructive plans with objectives, stakeholders, constraints, steps, risks, and measurable success criteria. Use ethical, lawful scenarios.',fields:[['title','Plan name','text'],['scenario','Scenario','select','Build a website,Improve a community,Secure a bank,Prepare for an exam,Resolve a disagreement,Persuade ethically,Build a sustainable business'],['objective','Objective','textarea'],['stakeholders','People and groups involved','textarea'],['resources','Available resources','textarea'],['constraints','Rules and constraints','textarea'],['steps','Plan and next actions','textarea'],['risks','Risks and safeguards','textarea'],['successCriteria','How success will be measured','textarea'],['status','Status','select','Draft,In progress,Review,Completed']]}
};
function businessToolRows(key){return state.records.filter(r=>r.kind==='task'&&r.data?.recordType==='business_tool'&&r.data?.toolKey===key)}
function renderBusinessTools(){
 const keys=Object.keys(BUSINESS_TOOL_DEFS),active=BUSINESS_TOOL_DEFS[state.toolTab]?state.toolTab:'operations',def=BUSINESS_TOOL_DEFS[active],rows=businessToolRows(active);

 const total=keys.reduce((n,k)=>n+businessToolRows(k).length,0);
 const finance=moneyTotals();
 const insight=businessToolInsight(active,rows);
 $('page-content').innerHTML=`<style>
 .bt-tabs{display:flex;gap:8px;flex-wrap:wrap;margin:14px 0}.bt-tabs .button{font-size:12px;padding:8px 11px}
 .bt-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:12px;margin:14px 0}.bt-field{display:flex;flex-direction:column;gap:5px;margin:10px 0}.bt-field input,.bt-field select,.bt-field textarea{width:100%;padding:10px;border:1px solid var(--border,#d9dee7);border-radius:8px;background:var(--surface,#fff);color:inherit;font:inherit}.bt-field textarea{min-height:72px;resize:vertical}.bt-list{display:grid;gap:10px;margin-top:14px}.bt-item{border:1px solid var(--border,#e1e5eb);border-radius:10px;padding:13px;background:var(--card,#fff)}.bt-item-head{display:flex;justify-content:space-between;gap:12px;align-items:flex-start;flex-wrap:wrap}.bt-item p{margin:6px 0;white-space:pre-wrap}.bt-muted{font-size:12px;color:var(--muted,#687386)}.bt-actions{display:flex;gap:7px;flex-wrap:wrap;margin-top:9px}.bt-actions .button{font-size:12px;padding:6px 9px}.bt-empty{padding:24px;text-align:center;color:var(--muted,#687386);border:1px dashed var(--border,#d9dee7);border-radius:10px}
 </style>
 <div class="page-heading"><div><h2>${active==='strategy'?'Strategy Lab':'Business Tools'}</h2><p class="muted tiny"></p></div><span class="pill">${total} tool records</span></div>
 <div class="grid">${stat('Actual revenue',moneyFmt(finance.income),'From existing Money records')}${stat('Actual expenses',moneyFmt(finance.expenses),'From existing Money records')}${stat('Actual profit',moneyFmt(finance.profit),'Revenue minus expenses')}${stat('Business tool records',String(total),'Across all modules')}</div>

 ${insight?`<div class="card" style="margin-bottom:12px"><strong>Summary</strong><p class="muted tiny" style="margin:6px 0 0">${escapeHtml(insight)}</p></div>`:''}
 <section class="card"><div class="page-heading"><div><h2>${escapeHtml(def.label)}</h2><p class="muted tiny">${escapeHtml(def.desc)}</p></div><div class="row-actions">${active==='strategy'?'<button type="button" class="button" id="strategy-random">Choose random scenario</button>':''}${canEdit()?'<button type="button" class="button primary" id="bt-add">＋ Add record</button>':''}</div></div>
 <div class="toolbar"><input id="bt-search" placeholder="Search this module…" aria-label="Search this module"><span class="tiny muted">${rows.length} records</span></div>
 <div id="bt-form-host"></div><div class="bt-list" id="bt-list">${rows.map(r=>businessToolCard(r,def)).join('')||'<div class="bt-empty">No records yet. Add your first record to start using this module.</div>'}</div>
 <div class="row-actions" style="margin-top:14px"><button type="button" class="button" id="bt-export">Export module CSV</button></div></section>`;

 $('bt-add')?.addEventListener('click',()=>showBusinessToolForm(active,null));
 $('strategy-random')?.addEventListener('click',()=>{const scenarios=BUSINESS_TOOL_DEFS.strategy.fields.find(f=>f[0]==='scenario')[3].split(',');const choice=scenarios[Math.floor(Math.random()*scenarios.length)];showBusinessToolForm('strategy',null,{scenario:choice});});
 $('bt-search')?.addEventListener('input',e=>{const q=e.target.value.toLowerCase();$('bt-list').querySelectorAll('.bt-item').forEach(el=>el.classList.toggle('hidden',!el.textContent.toLowerCase().includes(q)))});
 $('bt-export').onclick=()=>downloadCsv(`businessos-${active}.csv`,[['Field','Value'],...rows.flatMap(r=>Object.entries(r.data).filter(([k])=>!['recordType','toolKey'].includes(k)).map(([k,v])=>[k,v]))]);
 $('page-content').querySelectorAll('[data-bt-edit]').forEach(b=>b.addEventListener('click',()=>showBusinessToolForm(active,rows.find(r=>r.id===b.dataset.btEdit))));
 $('page-content').querySelectorAll('[data-bt-delete]').forEach(b=>b.addEventListener('click',()=>deleteBusinessToolRecord(b.dataset.btDelete)));
}
function businessToolCard(record,def){const entries=def.fields.filter(f=>record.data[f[0]]!==undefined&&record.data[f[0]]!=='').map(f=>`<p><span class="bt-muted">${escapeHtml(f[1])}:</span> ${escapeHtml(record.data[f[0]])}</p>`).join('');return `<article class="bt-item" data-bt-record="${escapeHtml(record.id)}"><div class="bt-item-head"><strong>${escapeHtml(record.data.title||'Untitled record')}</strong><span class="pill">${escapeHtml(record.data.status||'Recorded')}</span></div>${entries}<div class="bt-muted">Updated ${new Date(record.updated_at||record.created_at).toLocaleString()}</div><div class="bt-actions">${canEdit()?`<button type="button" class="button" data-bt-edit="${escapeHtml(record.id)}">Edit</button>`:''}${canAdmin()?`<button type="button" class="button danger" data-bt-delete="${escapeHtml(record.id)}">Delete</button>`:''}</div></article>`}
function showBusinessToolForm(key,record,preset={}){
 const def=BUSINESS_TOOL_DEFS[key],host=$('bt-form-host');if(!host||!def)return;
 const fields=def.fields.map(([name,label,type='text',opts])=>{
  const value=record?.data?.[name]??preset?.[name]??'';let control;
  if(type==='select')control=`<select name="${name}">${String(opts||'').split(',').map(v=>`<option ${String(value)===v?'selected':''}>${escapeHtml(v)}</option>`).join('')}</select>`;
  else if(type==='textarea')control=`<textarea name="${name}" maxlength="5000">${escapeHtml(value)}</textarea>`;
  else {const numberAttrs=type==='number'?(key==='risk'&&(name==='likelihood'||name==='impact')?'min="1" max="5" step="1"':`min="0" step="any"`):'';const maxAttr=type==='text'?'maxlength="250"':'';control=`<input name="${name}" type="${type}" value="${escapeHtml(value)}" ${numberAttrs} ${maxAttr}>`}
  return `<label class="bt-field"><span>${escapeHtml(label)}</span>${control}</label>`;
 }).join('');
 host.innerHTML=`<form id="bt-form" class="card" style="margin:12px 0"><h3>${record?'Edit':'Add'} ${escapeHtml(def.label)} record</h3><div class="bt-grid">${fields}</div><div class="row-actions"><button type="submit" class="button primary">Save record</button><button type="button" class="button" id="bt-cancel">Cancel</button></div><p class="message" id="bt-form-message" aria-live="polite"></p></form>`;
 guideEntry($('bt-form'),'business_tool',record,def.label);
 host.scrollIntoView({behavior:'smooth',block:'nearest'});$('bt-cancel').onclick=()=>host.innerHTML='';
 $('bt-form').addEventListener('submit',async e=>{
  e.preventDefault();if(!canEdit()||e.currentTarget.querySelector('[type=submit]')?.disabled)return;
  const data={recordType:'business_tool',toolKey:key};for(const [name] of def.fields)data[name]=new FormData(e.currentTarget).get(name)?.toString().trim()||'';
  const message=$('bt-form-message');
  if(!data.title){message.textContent='Please enter a name or title.';return}
  if(data.title.length>250){message.textContent='The name or title must be 250 characters or fewer.';return}
  for(const [name,label,type] of def.fields){const value=data[name];
   if(type==='number'&&value!==''&&(!Number.isFinite(Number(value))||Number(value)<0)){message.textContent=`${label} must be a valid number that is zero or greater.`;return}
   if(type==='date'&&value&&!isValidDateOnly(value)){message.textContent=`${label} must be a real calendar date.`;return}
   if(type==='email'&&value&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)){message.textContent=`Please enter a valid ${label.toLowerCase()}.`;return}
   if(type==='textarea'&&value.length>5000){message.textContent=`${label} must be 5,000 characters or fewer.`;return}
   if(type==='text'&&value.length>250){message.textContent=`${label} must be 250 characters or fewer.`;return}
   if(key==='risk'&&(name==='likelihood'||name==='impact')&&value!==''&&(!Number.isInteger(Number(value))||Number(value)<1||Number(value)>5)){message.textContent=`${label} must be a whole number from 1 to 5.`;return}
   if(key==='performance'&&name==='target'&&value!==''&&Number(value)<=0){message.textContent='Target must be greater than zero to calculate attainment.';return}
  }
  if(key==='risk'&&Boolean(data.likelihood)!==Boolean(data.impact)){message.textContent='Enter both likelihood and impact to calculate a risk score.';return}
  const payload={organization_id:state.organization.id,business_id:state.business.id,kind:'task',data,updated_at:new Date().toISOString()};
  const saveButton=e.currentTarget.querySelector('[type="submit"]');const idle=saveButton.textContent;saveButton.disabled=true;saveButton.textContent='Saving…';
  let saved;
  try{saved=await commitRecord(payload,record)}
  catch(err){message.textContent=err.message||'Could not save this record.';saveButton.disabled=false;saveButton.textContent=idle;return}
  try{await finishRecord(saved,record,def.label,'business_tool')}
  catch(err){console.error(err);toast('Saved. Refresh to see the latest records.')}
 });
}
async function deleteBusinessToolRecord(id){if(!canAdmin()||!confirm('Delete this business tool record?'))return;try{const {data,error}=await state.supabase.from('records').delete().eq('id',id).eq('organization_id',state.organization.id).eq('business_id',state.business.id).select('id');if(error)throw error;if(!data?.length)throw new Error('No matching record was deleted. Refresh and check that the record still exists.');await writeAudit('Deleted',BUSINESS_TOOL_DEFS[state.toolTab]?.label||'Business tool',id);await loadPageData();renderBusinessTools();toast('Record deleted.')}catch(err){toast(err.message||'Could not delete this record.')}}

async function writeAudit(action,entity,detail){
 try{if(!state.supabase||!state.organization?.id||!state.business?.id)return;const payload={organization_id:state.organization.id,business_id:state.business.id,kind:'task',data:{recordType:'audit_log',title:`${action}: ${entity}`,action,entity,detail:String(detail||'').slice(0,500),actor:state.membership?.display_name||state.user?.email||'Workspace member',status:'Recorded',recordedAt:new Date().toISOString()},updated_at:new Date().toISOString()};const {error}=await state.supabase.from('records').insert(payload);if(error)console.warn('Audit entry could not be saved:',error.message)}catch(err){console.warn('Audit entry could not be saved:',err)}
}
function renderAuditLog(){
 const entries=state.records.filter(r=>r.data?.recordType==='audit_log');
 $('page-content').innerHTML=`<div class="page-heading"><div><h2>Audit Log</h2><p class="muted tiny">A workspace activity trail for supported BusinessOS record changes. Entries are stored with this workspace’s records.</p></div><span class="pill">${entries.length} entries</span></div><div class="table-wrap"><table><thead><tr><th>Time</th><th>Action</th><th>Item</th><th>Actor</th><th>Details</th></tr></thead><tbody>${entries.map(r=>`<tr><td>${escapeHtml(new Date(r.data.recordedAt||r.created_at).toLocaleString())}</td><td>${escapeHtml(r.data.action||'—')}</td><td>${escapeHtml(r.data.entity||'—')}</td><td>${escapeHtml(r.data.actor||'—')}</td><td>${escapeHtml(r.data.detail||'—')}</td></tr>`).join('')||'<tr><td colspan="5" class="empty">No supported changes have been recorded yet.</td></tr>'}</tbody></table></div><p class="tiny muted" style="margin-top:12px">This is an application-level activity log, not a tamper-proof security audit. Database administrators may still alter stored records.</p>`;
}
function renderReportsIntelligence(){
 const records=state.records||[],tools=records.filter(r=>r.data?.recordType==='business_tool'),byKey=Object.entries(BUSINESS_TOOL_DEFS).map(([key,def])=>({key,label:def.label,count:tools.filter(r=>r.data.toolKey===key).length})).filter(x=>x.count);
 const money=moneyTotals(),tasks=records.filter(r=>r.kind==='task'&&!['offer','industry','business_tool','audit_log'].includes(r.data?.recordType));
 const overdue=tasks.filter(r=>{const due=String(r.data?.dueDate||r.data?.due_date||'');return isOpenStatus(r.data?.status)&&isValidDateOnly(due)&&due<localDateISO()}).length;
 const invoiceRows=businessToolRows('invoices'),outstanding=invoiceRows.filter(r=>isOpenStatus(r.data.status)).reduce((n,r)=>n+Math.max(0,Number(r.data.amount||0)-Number(r.data.paidAmount||0)),0);
 const riskRows=businessToolRows('risk'),highRisks=riskRows.filter(r=>Number(r.data.likelihood||0)*Number(r.data.impact||0)>=15&&isOpenStatus(r.data.status)).length;
 $('page-content').innerHTML=`<div class="page-heading"><div><h2>Business reports</h2><p class="muted tiny">Totals exclude missing entries.</p></div><button class="button" id="reports-export">Export CSV</button></div>
 <div class="grid">${stat('Recorded revenue',moneyFmt(money.income),'Cleared income transactions')}${stat('Recorded expenses',moneyFmt(money.expenses),'Cleared expense transactions')}${stat('Recorded profit',moneyFmt(money.profit),'Revenue less expenses')}${stat('Overdue work',String(overdue),'Based on dated open tasks')}</div>
 <div class="grid" style="margin-top:12px">${stat('Outstanding invoices',moneyFmt(outstanding),'Entered invoices only')}${stat('High-scoring open risks',String(highRisks),'Likelihood × impact ≥ 15')}${stat('Surveys',String(state.surveys.length),'Created in this workspace')}${stat('Business tool records',String(tools.length),'Across connected modules')}</div>
 <section class="card" style="margin-top:16px"><h3 style="margin-top:0">Module activity</h3><div class="table-wrap"><table><thead><tr><th>Module</th><th>Saved records</th></tr></thead><tbody>${byKey.map(x=>`<tr><td>${escapeHtml(x.label)}</td><td>${x.count}</td></tr>`).join('')||'<tr><td colspan="2" class="empty">No module records have been entered yet.</td></tr>'}</tbody></table></div></section>
 <p class="tiny muted" style="margin-top:12px">This is an operational snapshot, not an audited financial statement. Figures depend on the completeness and accuracy of entered records.</p>`;
 $('reports-export').onclick=()=>downloadCsv('businessos-cross-module-snapshot.csv',[['Metric','Value'],['Recorded revenue',money.income],['Recorded expenses',money.expenses],['Recorded profit',money.profit],['Overdue work',overdue],['Outstanding invoices',outstanding],['High-scoring open risks',highRisks],['Surveys',state.surveys.length],...byKey.map(x=>[x.label,x.count])]);
}
function renderGlobalSearch(){
 sectionMatches=null;
 const total=(state.records||[]).length+(state.surveys||[]).length;
 $('page-content').innerHTML=`<div class="page-heading"><div><h2>Global Search</h2><p class="muted tiny">Search by name, reference, or keyword.</p></div></div><div class="toolbar"><input id="global-search-input" placeholder="Search names, statuses, owners, dates, notes…" aria-label="Search all workspace records and surveys" style="max-width:560px;width:100%"><button type="button" class="button" id="global-search-clear">Clear</button><span id="global-search-count" class="tiny muted">${total} items available</span></div><div id="global-search-results" class="bt-list" aria-live="polite"><div class="bt-empty">Enter a keyword to search saved records and surveys.</div></div>`;
 const input=$('global-search-input'),host=$('global-search-results'),countLabel=$('global-search-count');
 const destination=r=>{
  if(r._type==='survey')return 'Surveys';
  const d=r.data||{};
  if(d.recordType==='business_tool')return d.toolKey==='strategy'?'Strategy Lab':'Business Tools';
  if(d.recordType==='offer'||r.kind==='finance')return 'Money';
  if(d.recordType==='industry')return 'Industry Workspace';
  return ({customer:'Customers',appointment:'Appointments',legal:'Business Management',task:'Projects & Tasks'})[r.kind]||'Business Management';
 };
 const label=r=>r._type==='survey'?(r.title||r.name||r.data?.title||'Untitled survey'):(r.data?.title||r.data?.name||r.data?.recordTitle||'Untitled record');
 function runSearch(){
  const terms=input.value.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);
  if(!terms.length){sectionMatches=null;const panel=document.querySelector('.section-report');if(panel)sectionReport(panel);host.innerHTML='<div class="bt-empty">Enter a keyword to search saved records and surveys.</div>';countLabel.textContent=`${total} items available`;return;}
  const items=[...(state.records||[]),...(state.surveys||[]).map(s=>({...s,_type:'survey'}))];
  const matches=items.map(r=>{
   const data=r.data||r, title=String(label(r)), searchable=[r.kind,r._type,title,...Object.entries(data).filter(([k,v])=>v!==null&&v!==undefined&&typeof v!=='object').map(([k,v])=>`${k} ${v}`)].join(' ').toLocaleLowerCase();
   const ok=terms.every(t=>searchable.includes(t));if(!ok)return null;
   const titleText=title.toLocaleLowerCase();let score=terms.reduce((n,t)=>n+(titleText===t?8:titleText.startsWith(t)?5:titleText.includes(t)?3:searchable.includes(t)?1:0),0);
   const updated=new Date(r.updated_at||r.created_at||0).getTime()||0;
   return {record:r,title,score,updated,summary:Object.entries(data).filter(([k,v])=>v!==null&&v!==undefined&&v!==''&&!['notes','recordType','toolKey'].includes(k)&&typeof v!=='object').slice(0,5).map(([k,v])=>`${k}: ${v}`).join(' · ')};
  }).filter(Boolean).sort((a,b)=>b.score-a.score||b.updated-a.updated);
  sectionMatches=matches.map(x=>({label:x.title,kind:x.record.kind||'Survey',day:x.record.created_at?.slice(0,10)}));
  const panel=document.querySelector('.section-report');if(panel)sectionReport(panel);
  countLabel.textContent=matches.length+' matches';
  host.innerHTML=matches.slice(0,100).map(x=>`<article class="bt-item"><div class="bt-item-head"><div><strong>${escapeHtml(x.title)}</strong><div class="bt-muted">${escapeHtml(x.record._type==='survey'?'Survey':x.record.kind||'Record')} · ${escapeHtml(x.record.data?.status||x.record.status||'Saved')}</div></div><button type="button" class="button" data-goto="${escapeHtml(destination(x.record))}">Open section</button></div>${x.summary?`<p class="bt-muted">${escapeHtml(x.summary)}</p>`:''}<small class="bt-muted">Updated ${x.updated?escapeHtml(new Date(x.updated).toLocaleString()):'Date unavailable'}</small></article>`).join('')||'<div class="bt-empty">No matching records or surveys found. Try fewer or different keywords.</div>';
  bindGoto();
 }
 input.addEventListener('input',runSearch);
 $('global-search-clear').addEventListener('click',()=>{input.value='';runSearch();input.focus()});
 input.addEventListener('keydown',e=>{if(e.key==='Escape'){$('global-search-clear').click()}});
}

function renderAlertsReminders(){
 const today=localDateISO(),horizonDate=new Date();horizonDate.setDate(horizonDate.getDate()+7);const horizon=localDateISO(horizonDate),alerts=[];
 const dateFields=[['dueDate','Work / invoice due'],['due_date','Work / invoice due'],['followUp','Customer follow-up'],['reviewDate','Document review'],['expiry','Expiry / renewal']];
 for(const r of state.records||[]){
  const d=r.data||{};if(isClosedStatus(d.status))continue;
  const seen=new Set();
  for(const [field,type] of dateFields){const due=String(d[field]||'').slice(0,10);if(!isValidDateOnly(due)||seen.has(due))continue;seen.add(due);if(due>horizon)continue;
   const urgency=due<today?'overdue':due===today?'today':'upcoming';
   alerts.push({title:d.title||d.name||d.recordTitle||'Untitled item',type,due,status:d.status||'Open',kind:r.kind,urgency});
  }
 }
 sectionAlerts=alerts;
 const rank={overdue:0,today:1,upcoming:2};alerts.sort((a,b)=>rank[a.urgency]-rank[b.urgency]||a.due.localeCompare(b.due)||a.title.localeCompare(b.title));
 const overdue=alerts.filter(a=>a.urgency==='overdue').length,todayCount=alerts.filter(a=>a.urgency==='today').length,upcoming=alerts.filter(a=>a.urgency==='upcoming').length;
 const rows=alerts.map(a=>{const label=a.urgency==='overdue'?'Overdue':a.urgency==='today'?'Due today':'Coming up';const color=a.urgency==='overdue'?'red':a.urgency==='today'?'yellow':'blue';return `<div class="list-item"><div><strong>${escapeHtml(a.title)}</strong><small>${escapeHtml(a.type)} · ${escapeHtml(a.status)} · ${escapeHtml(a.kind||'Record')}</small></div><span class="pill ${color}">${label} · ${escapeHtml(a.due)}</span></div>`}).join('');
 $('page-content').innerHTML=`<div class="page-heading"><div><h2>Alerts &amp; Reminders</h2><p class="muted tiny">Due dates, follow-ups, reviews, and renewals from saved records. Upcoming reminders cover the next seven days.</p></div><span class="pill">${alerts.length} reminders</span></div><div class="grid">${stat('Overdue',String(overdue),'Past due dates')}${stat('Due today',String(todayCount),'Needs attention today')}${stat('Coming up',String(upcoming),'Next seven days')}${stat('Total reminders',String(alerts.length),'Open dated items')}</div><div class="list" style="margin-top:16px">${rows||'<div class="empty">No overdue, today, or upcoming reminders in the next seven days.</div>'}</div><p class="tiny muted" style="margin-top:14px">These are in-app reminders based on dates already entered. Push notifications, email delivery, and background scheduling are not configured.</p>`;
}

function businessToolInsight(key,rows){
 const data=rows.map(r=>r.data||{}),today=localDateISO();
 if(key==='operations'){const open=data.filter(x=>isOpenStatus(x.status)).length,late=data.filter(x=>isOpenStatus(x.status)&&isValidDateOnly(String(x.dueDate||''))&&x.dueDate<today).length,blocked=data.filter(x=>normalizeStatus(x.status)==='blocked').length;return `${open} open tasks · ${late} overdue · ${blocked} blocked.`}
 if(key==='inventory'){const measured=data.filter(x=>hasNumericValue(x.quantity)&&hasNumericValue(x.reorderAt)),low=measured.filter(x=>Number(x.quantity)<=Number(x.reorderAt));const valued=data.filter(x=>hasNumericValue(x.quantity)&&hasNumericValue(x.unitCost));const value=valued.reduce((n,x)=>n+Number(x.quantity)*Number(x.unitCost),0);return `${low.length} of ${measured.length} measured items are at or below reorder threshold · estimated stock value ${moneyFmt(value)} across ${valued.length} valued items.`}
 if(key==='risk'){const rated=data.map(x=>({name:x.title,score:Number(x.likelihood||0)*Number(x.impact||0),status:x.status})).filter(x=>x.score>0);const high=rated.filter(x=>x.score>=15&&isOpenStatus(x.status)).length;const top=rated.sort((a,b)=>b.score-a.score)[0];return `${high} high-scoring unresolved risks (score 15–25). ${top?`Highest recorded score: ${top.score}/25 (${top.name}).`:'Add likelihood and impact scores to assess risks.'}`}
 if(key==='crm'){const due=data.filter(x=>isValidDateOnly(String(x.followUp||''))&&x.followUp<=today&&normalizeStatus(x.stage)!=='inactive');return `${data.length} relationships tracked · ${due.length} follow-ups due today or earlier.`}
 if(key==='workforce'){const active=data.filter(x=>normalizeStatus(x.status)==='active').length;return `${active} active team entries · ${data.length-active} other or unclassified entries.`}
 if(key==='documents'){const due=data.filter(x=>isValidDateOnly(String(x.reviewDate||''))&&x.reviewDate<=today&&isOpenStatus(x.status));return `${due.length} documents need review or have passed their review date.`}
 if(key==='decisions'){const a=data.reduce((n,x)=>n+(Number(x.optionABenefit||0)-Number(x.optionACost||0)),0),b=data.reduce((n,x)=>n+(Number(x.optionBBenefit||0)-Number(x.optionBCost||0)),0);return `Across saved scenarios, Option A estimated net ${moneyFmt(a)} · Option B estimated net ${moneyFmt(b)}. Estimates depend on entered assumptions.`}
 if(key==='performance'){const measured=data.filter(x=>x.target!==''&&x.target!==null&&x.target!==undefined&&x.actual!==''&&x.actual!==null&&x.actual!==undefined&&Number.isFinite(Number(x.target))&&Number(x.target)>0&&Number.isFinite(Number(x.actual)));const avg=measured.length?measured.reduce((n,x)=>n+Number(x.actual)/Number(x.target),0)/measured.length*100:0;return `${measured.length} KPIs with valid target and actual values · average target attainment ${measured.length?avg.toFixed(1)+'%':'not yet available'}.`}
 if(key==='automation'){const enabled=data.filter(x=>normalizeStatus(x.status)==='enabled (manual)').length;return `${enabled} workflows marked Enabled (manual). These are documented rules only; no background automation is executed by this page.`}
 if(key==='cashflow'){const movement=data.filter(x=>hasNumericValue(x.expectedInflow)&&hasNumericValue(x.expectedOutflow)).map(x=>Number(x.expectedInflow)-Number(x.expectedOutflow));const closing=data.filter(x=>hasNumericValue(x.startingCash)&&hasNumericValue(x.expectedInflow)&&hasNumericValue(x.expectedOutflow)).map(x=>Number(x.startingCash)+Number(x.expectedInflow)-Number(x.expectedOutflow));const average=movement.length?movement.reduce((a,b)=>a+b,0)/movement.length:null;const low=closing.length?Math.min(...closing):null,high=closing.length?Math.max(...closing):null;return `${data.length} scenarios saved · average net movement ${average===null?'not yet available':moneyFmt(average)} across ${movement.length} complete inflow/outflow scenarios · closing-balance range ${low===null?'not yet available':`${moneyFmt(low)} to ${moneyFmt(high)}`} across ${closing.length} fully completed scenarios. Alternatives are compared, not added together.`}
 if(key==='workload'){const measured=data.filter(x=>hasNumericValue(x.assignedHours)&&hasNumericValue(x.capacityHours));const assigned=measured.reduce((n,x)=>n+Number(x.assignedHours),0),capacity=measured.reduce((n,x)=>n+Number(x.capacityHours),0),over=measured.filter(x=>Number(x.assignedHours)>Number(x.capacityHours)).length,unmeasured=data.length-measured.length;return `${measured.length} measured entries · ${assigned} assigned hours against ${capacity} stated capacity hours · ${over} entries exceed capacity · ${unmeasured} entries need both hour values before comparison.`}
 if(key==='market'){const high=data.filter(x=>normalizeStatus(x.impact)==='high'&&isOpenStatus(x.status)).length;return `${data.length} recorded observations · ${high} high-impact items remain open. Evidence is based only on sources entered by your team.`}
 if(key==='invoices'){const outstanding=data.filter(x=>isOpenStatus(x.status)).reduce((n,x)=>n+Math.max(0,Number(x.amount||0)-Number(x.paidAmount||0)),0);const overdue=data.filter(x=>isValidDateOnly(String(x.dueDate||''))&&x.dueDate<today&&isOpenStatus(x.status)).length;return `${data.length} invoices · ${moneyFmt(outstanding)} outstanding from entered amounts · ${overdue} overdue. No payment is processed here.`}
 if(key==='projects'){const active=data.filter(x=>isOpenStatus(x.status)).length,over=data.filter(x=>isOpenStatus(x.status)&&isValidDateOnly(String(x.dueDate||''))&&x.dueDate<today).length,budget=data.reduce((n,x)=>n+Number(x.budget||0),0),spent=data.reduce((n,x)=>n+Number(x.spent||0),0);return `${active} active projects · ${over} past target date · ${moneyFmt(spent)} spent of ${moneyFmt(budget)} recorded budgets.`}
 if(key==='strategy'){const active=data.filter(x=>isOpenStatus(x.status)).length;return `${data.length} plans saved · ${active} still in progress or review. Plans are prompts for lawful, constructive decision-making.`}
 return '';
}



function updateSaleExample(){
 const price=Number($('sale-price').value),net=price-550;
 $('sale-total').textContent=moneyFmt(price);
 $('sale-net').textContent=moneyFmt(net);
 $('sale-label').textContent=net<0?'Loss before overhead':'Margin before overhead';
 const example=$('sale-price').closest('.sale-example');
 example.style.setProperty('--margin',net<0?'#b34030':'#078071');
 $('sale-net').style.color='var(--margin)';
 const parts=[480,70,Math.max(0,net)];
 example.querySelectorAll('.due-bar i').forEach((bar,i)=>bar.style.width=100*parts[i]/Math.max(550,price)+'%');
}
$('sale-price').addEventListener('input',updateSaleExample);
updateSaleExample();

// Subsection reports use only the records loaded for the current workspace.
function sectionSource(page){
 const records=state.records||[],members=state.memberships||[];
 const row=r=>({...r.data,day:(r.created_at||'').slice(0,10),label:r.data.title||r.data.name||r.data.recordTitle||r.kind,kind:r.data.recordType||r.kind});
 const all=records.map(row),today=localDateISO();
 const dated=d=>!d?'Undated':d<today?'Past':d===today?'Today':'Future';
 const pick=(rows,a,b,title='Records added',c='day')=>({rows:rows.map(r=>({...r,weight:1,day:r[c]||'',month:(r[c]||'').slice(0,7)||'Undated'})),a,b,title});
 const byKind=k=>records.filter(r=>r.kind===k).map(row);
 const tasks=reviewRows('task').map(r=>({...r,label:r.title,due:dated(r.due_date||r.dueDate)}));
 switch(page){
 case 'Projects & Tasks':return pick(tasks,'priority','due');
 case 'Business Management':return pick(byKind('legal').map(r=>({...r,expiryWindow:dated(r.expiry)})),'category','expiryWindow');
 case 'Industry Workspace':return pick(industryRows().map(row),'recordTypeLabel','status');
 case 'Customers':return pick(byKind('customer').map(r=>({...r,contactMethod:r.email&&r.phone?'Email and phone':r.email?'Email':r.phone?'Phone':'No contact details'})),'relationship','contactMethod','Contacts added');
 case 'Appointments':return pick(byKind('appointment').map(r=>({...r,timeSlot:!r.time?'No time':r.time<'12:00'?'Morning':r.time<'17:00'?'Afternoon':'Evening'})),'status','timeSlot','Appointments by scheduled date','date');
 case 'Money':return pick(byKind('finance'),'direction','status','Transaction count by date','date');
 case 'Surveys':return pick((state.surveys||[]).map(s=>({label:s.title,status:s.status,questions:s.questions?.length||0,day:s.created_at?.slice(0,10)})),'status','questions','Surveys created');
 case 'Team & Access':return pick(members.map(m=>({label:m.display_name||'Team member',role:m.role,account:m.user_id,day:m.created_at?.slice(0,10),memberId:m.id})),'role','month','People joined');
 case 'Team Messages':
 if(state.mode!=='online'||state.teamMessagesError)return null;
 return pick((state.teamMessages||[]).map(m=>({label:members.find(x=>x.user_id===m.sender_user_id)?.display_name||'Team member',day:m.created_at?.slice(0,10),weekday:new Date(m.created_at).toLocaleDateString(undefined,{weekday:'long'})})),'label','weekday','Loaded messages');
 case 'Audit Log':return pick(all.filter(r=>r.kind==='audit_log'),'action','entity','Logged changes');
 case 'Business Tools':case 'Strategy Lab':{
 const key=BUSINESS_TOOL_DEFS[state.toolTab]?state.toolTab:'operations';
 const rows=businessToolRows(key).map(row);
 const fields=BUSINESS_TOOL_DEFS[key].fields.filter(f=>f[2]==='select').map(f=>f[0]);
 return pick(rows,fields[0]||'month',fields[1]||'label',BUSINESS_TOOL_DEFS[key].label+' added');
 }
 case 'Alerts & Reminders':return pick(sectionAlerts,'urgency','type','Due dates','due');
 case 'Global Search':return pick(sectionMatches||[...all,...(state.surveys||[]).map(s=>({label:s.title,kind:'Survey',day:s.created_at?.slice(0,10),status:s.status}))],'kind','month','Searchable items added');
 case 'Settings':return pick(all.map(r=>({...r,age:!r.day?'Unknown':(Date.now()-Date.parse(r.day))/86400000<30?'Last 30 days':'Older'})),'kind','age','Workspace inventory by creation date');
 case 'Analytics':return pick(tasks,'status','priority','Tasks created');
 case 'Reports & Intelligence':return pick(all.filter(r=>r.kind!=='audit_log'),'kind','month','Business records added');
 case 'Overview':return pick(all.filter(r=>r.kind!=='audit_log'),'kind','month','Workspace activity');
 default:return null;
 }
}
let sectionAlerts=[],sectionMatches=null;
function fieldCaption(key){
 return ({label:'Name',role:'Role',account:'Account ID',day:'Date',month:'Month',due:'Due date',expiryWindow:'Expiry',recordTypeLabel:'Record type',kind:'Record type',questions:'Questions per survey'})[key]||key.replace(/([A-Z])/g,' $1').replace(/^./,x=>x.toUpperCase());
}
function sectionDirectory(rows,key){
 const buckets=new Map();
 for(const r of rows){
  const value=String(r[key]??'Unspecified');
  if(!buckets.has(value))buckets.set(value,[]);
  buckets.get(value).push(r);
 }
 return [...buckets].map(([name,items])=>`<details><summary>${escapeHtml(name)} <small>${items.length}</small></summary>${items.map(r=>{
 const info=Object.entries(r).filter(([k,v])=>!['memberId','weight','month','label','recordType','toolKey','public_token'].includes(k)&&typeof v!=='object'&&v!=null&&v!=='');
 return `<details><summary>${escapeHtml(r.label||r.title||r.name||'Record')}</summary><dl>${info.map(([k,v])=>'<dt>'+escapeHtml(fieldCaption(k))+'</dt><dd>'+escapeHtml(v)+'</dd>').join('')}</dl>
 ${r.memberId&&canAdmin()&&state.mode==='online'?'<button class="button" data-person="'+escapeHtml(r.memberId)+'">Change role</button>':''}</details>`;
 }).join('')}</details>`).join('');
}
function sectionReport(panel){
 const source=sectionSource(state.page);if(!source)return;
 const {rows,a,b,title}=source;
 panel.innerHTML=`<div class="report-title"><h2>${escapeHtml(title)}</h2><label>Chart history <select><option value="3">3 months</option><option value="6" selected>6 months</option><option value="12">12 months</option></select></label></div>
 <div class="trend"></div><div class="splits">${distribution(rows,a,fieldCaption(a))}${distribution(rows,b,fieldCaption(b))}</div>
 <div class="report-title"><h3>${state.page==='Team & Access'?'People by role':'Browse by '+fieldCaption(a).toLowerCase()} · ${rows.length}</h3><input type="search" aria-label="Filter directory" placeholder="Find a name or group"></div><div class="directory"></div>`;
 const period=panel.querySelector('select'),filter=panel.querySelector('input');
 function trend(){
  const n=+period.value,now=new Date(),start=localDateISO(new Date(now.getFullYear(),now.getMonth()+1-n,1));
  panel.querySelector('.trend').innerHTML=reviewTrend(rows,n,false)+'<p>Monthly counts from '+start+' through this month. Breakdowns below include all loaded dates.</p>';
 }
 function browse(){
  const q=filter.value.toLowerCase().trim();
  const list=panel.querySelector('.directory');
  list.innerHTML=sectionDirectory(rows.filter(r=>[r.label,r.title,r[a]].some(x=>String(x??'').toLowerCase().includes(q))),a)||'<p>No entries found.</p>';
  if(q)list.querySelectorAll(':scope > details').forEach(d=>d.open=true);
  list.querySelectorAll('[data-person]').forEach(btn=>btn.onclick=()=>changeMemberRole(btn.dataset.person));
 }
 period.onchange=trend;filter.oninput=browse;trend();browse();
}

function comparePlot(title,pairs,format=String){
 const max=Math.max(1,...pairs.map(([,v])=>Math.abs(v)));
 return '<figure><figcaption>'+escapeHtml(title)+'</figcaption>'+pairs.map(([k,v])=>`<div class="rank"><span>${escapeHtml(k)}</span><b>${format(v)}</b><i style="width:${100*Math.abs(v)/max}%;${v<0?'background:#ae392d':''}"></i></div>`).join('')+'</figure>';
}
function attachSectionReport(){
 const page=$('page-content');
 if(page.querySelector('.file-view,.path-index,.register'))return;
 if(!page.children.length||page.querySelector('.section-report')||Object.hasOwn(reviewPages,state.page)||state.page==='AI Advisor')return;
 const panel=document.createElement('section');panel.className='section-report';
 if(state.page==='Price comparison'){
  const form=$('price-options');if(!form)return;
  function plot(){
   if(!form.matches(':valid')){panel.textContent='Complete both options to compare.';return}
   const [cost,a,n,b,m]=Array.from(form.querySelectorAll('[type=number]'),el=>el.valueAsNumber);
   const pair=(x,y)=>[['A',x],['B',y]];
   panel.innerHTML='<h2>Sales scenarios</h2><div class="splits">'+comparePlot('Sales',pair(a*n,b*m),moneyFmt)+comparePlot('Variable cost',pair(cost*n,cost*m),moneyFmt)+comparePlot('Contribution per unit',pair(a-cost,b-cost),moneyFmt)+comparePlot('Contribution before fixed costs',pair((a-cost)*n,(b-cost)*m),moneyFmt)+'</div><p>Red bars represent losses. Length shows the absolute amount.</p>';
  }
  form.addEventListener('input',plot);plot();
 }else if(state.page==='Hiring Simulator'){
  const g=hiringGame;
  function hiring(role){
   const people=HIRING_ROLES[role].candidates;
   const scores=c=>role===g.role?g.interviews[c.name]||[]:[];
   panel.innerHTML='<h2>Interview comparison</h2><p>'+escapeHtml(role)+' · Simulation only</p><div class="splits">'+comparePlot('Listed skills',people.map(c=>[c.name,c.skills.length]))+comparePlot('Questions scored',people.map(c=>[c.name,scores(c).length]))+comparePlot('Total points awarded',people.map(c=>[c.name,scores(c).reduce((a,b)=>a+Number(b),0)]))+'</div>'+people.map(c=>'<details><summary>'+escapeHtml(c.name)+'</summary><p>'+escapeHtml(c.experience)+'</p><details><summary>Qualifications</summary><p>'+escapeHtml(c.education)+' · '+escapeHtml(c.skills.join(', '))+'</p></details></details>').join('');
  }
  hiring(g.role);
 }else sectionReport(panel);
 if(!panel.childElementCount&&!panel.textContent)return;
 page.append(panel);
 panel.querySelector('.directory')?.setAttribute('aria-label','Grouped records');
 const links=document.createElement('div');links.className='section-links';

 const destinations=[['Report',panel],['Browse records',panel.querySelector('.directory')],['Invite a person',$('inner-invite-form')]];

 destinations.forEach(([label,target])=>{
  if(!target)return;
  const button=document.createElement('button');button.type='button';button.textContent=label;
  button.onclick=()=>{target.scrollIntoView({block:'start'});target.setAttribute('tabindex','-1');target.focus({preventScroll:true})};
  links.append(button);
 });
 page.prepend(links);
}
new MutationObserver(attachSectionReport).observe($('page-content'),{childList:true});
attachSectionReport();

(function workspaceNavigation(){
 const app=$('app-view'),nav=$('main-nav'),finder=$('page-find'),recent=$('recent-pages');
 const links=[...nav.querySelectorAll('[data-page]')];
 recent.setAttribute('aria-label','Breadcrumb');
 const groups=Array.from(nav.querySelectorAll('details'));
 const menu=document.createElement('div'),results=document.createElement('div');
 menu.className='desk-menu';results.className='desk-menu';results.hidden=true;
 nav.append(menu,results);
 $('admin-link').onclick=()=>{if(matchMedia('(max-width:760px)').matches&&!app.classList.contains('sidebar-collapsed'))$('sidebar-toggle').click()};
 const icons=[
 'M3 10L12 3l9 7v11H3z M9 21v-8h6v8',
 'M3 6l2 2 4-5M12 6h9M3 16l2 2 4-5M12 16h9',
 'M3 6h18v14H3z M8 6V3h8v3 M3 11h18M10 11v2h4v-2',
 'M16 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M4 21a8 7 0 0 1 16 0',
 'M2 5h20v14H2z M2 9h20M6 15h4',
 'M3 20h18M5 16V9m7 7V4m7 12v-5',
 'M11 7a3 3 0 1 1-6 0 3 3 0 1 1 6 0M2 20a6 6 0 0 1 12 0M15 4a3 3 0 0 1 0 6m1 4q5 0 5 6',
 'M4 6h16M4 12h16M4 18h16M8 4v4m8 2v4m-6 2v4'];
 const names=['Today','Tasks','Operations','Customers','Finance','Planning','People','Workspace'];
 groups.forEach(g=>g.hidden=true);
 menu.innerHTML=names.map((name,i)=>`<a href="${i?'#/section/'+(i-1):'#/Overview'}" title="${name}" aria-label="${name}"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="${icons[i]}"/></svg><span>${name}</span></a>`).join('');
 function find(){
  const q=finder.value.trim().toLowerCase();
  menu.hidden=!!q;results.hidden=!q;results.replaceChildren();
  if(q)for(const b of links){
   const text=[b.dataset.page,b.textContent,b.closest('details').querySelector('summary span').textContent].join(' ').toLowerCase();
   if(!q.split(/\s+/).every(t=>text.includes(t)))continue;
   const link=document.createElement('a');
   link.href='#/'+encodeURIComponent(b.dataset.page);
   link.textContent=b.textContent.trim();results.append(link);
  }
  $('page-find-empty').hidden=!q||!!results.childElementCount;
 }
 finder.oninput=find;
 finder.onkeydown=e=>{
  if(e.key==='Escape'){finder.value='';find();finder.blur()}
  if(e.key==='Enter'&&finder.value.trim()){e.preventDefault();results.firstElementChild?.click()}
 };
 nav.addEventListener('click',e=>{
  if(!e.target.closest('a,[data-page]'))return;
  finder.value='';find();
  if(matchMedia('(max-width:760px)').matches&&!app.classList.contains('sidebar-collapsed'))$('sidebar-toggle').click();
 });
 const mobileMenu=document.createElement('button');
 mobileMenu.textContent='Menu';mobileMenu.className='button mobile-nav';mobileMenu.type='button';
 mobileMenu.onclick=()=>$('sidebar-toggle').click();
 app.querySelector('.topbar').prepend(mobileMenu);
 if(matchMedia('(max-width:760px)').matches&&!app.classList.contains('sidebar-collapsed'))$('sidebar-toggle').click();
 const compact=$('compact-view');
 function density(on){app.classList.toggle('compact-view',on);compact.setAttribute('aria-pressed',String(on))}
 try{density(localStorage.getItem('bos-density')==='compact')}catch{density(false)}
 compact.onclick=()=>{density(!app.classList.contains('compact-view'));try{localStorage.setItem('bos-density',app.classList.contains('compact-view')?'compact':'normal')}catch{}};
})();

// Hash paths keep deep links compatible with static hosting and survey links.
const sections=Array.from(document.querySelectorAll('#main-nav .chapter'));
const pageLinks=Array.from(document.querySelectorAll('#main-nav [data-page]'));
const pathFor=(...parts)=>'#/'+parts.map(encodeURIComponent).join('/');
const pathLink=(label,...parts)=>'<a href="'+escapeHtml(pathFor(...parts))+'">'+escapeHtml(label)+'</a>';
const listPositions=new Map();
let route=[],routeVersion=0;
function readPath(){
 try{route=location.hash.startsWith('#/')?location.hash.slice(2).split('/').map(decodeURIComponent):[]}catch{route=[]}
 const page=pageLinks.find(b=>b.dataset.page===route[0]);
 if(page)state.page=page.dataset.page;
 else if(!['sections','section'].includes(route[0])){route=[];state.page='Overview'}
}
async function followPath(){
 if(!state.business||$('app-view').classList.contains('hidden'))return;
 const ticket=++routeVersion;
 readPath();
 if(!['sections','section'].includes(route[0]))await loadPageData();
 if(ticket!==routeVersion)return;
 await renderPage();
 if(ticket!==routeVersion)return;
 $('page-content').scrollIntoView({block:'start'});
 window.scrollTo(0,0);
}
window.addEventListener('hashchange',()=>followPath().catch(showError));
function navigatePage(page){
 const next=pathFor(page);
 if(location.hash===next)followPath().catch(showError);
 else location.hash=next;
}
function chapterTitle(group){return group===sections[0]?'Tasks':group.querySelector('summary span').textContent}
function renderPath(){
 const admin=state.page==='Settings'&&route[1]==='admin';
 $('admin-link').hidden=!canAdmin();
 if(admin)$('admin-link').setAttribute('aria-current','page');else $('admin-link').removeAttribute('aria-current');
 const home=route[0]==='sections',hub=route[0]==='section';
 const active=pageLinks.find(b=>b.dataset.page===state.page);
 const group=hub?sections[Number(route[1])]:active?.closest('.chapter');
 const current=home?-1:!hub&&state.page==='Overview'?0:sections.indexOf(group)+1;
 document.querySelectorAll('#main-nav .desk-menu:first-of-type a').forEach((a,i)=>{
  if(!admin&&i===current)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');
 });
 const crumbs=[pathLink('Sections','sections')];
 pageLinks.forEach(b=>b.classList.toggle('active',!hub&&!home&&b===active));
 if(group&&!home&&current!==0){
  group.open=true;
  crumbs.push(pathLink(chapterTitle(group),'section',sections.indexOf(group)));
 }
 if(!home&&!hub&&active)crumbs.push(pathLink(active.textContent.trim(),state.page));
 $('recent-pages').innerHTML=crumbs.join(' / ');
 if(home||hub){
  const groups=hub&&group?[group]:sections;
  $('page-title').textContent=hub&&group?chapterTitle(group):'Workspace';
  $('page-content').innerHTML=workIndex(groups);
  return true;
 }
 if(route[0]!==state.page)route=[];
 if(admin){
  trail('Admin settings');$('page-title').textContent='Admin settings';
  renderAdminSettings();return true;
 }
 if(route[1]==='report'&&registers[state.page]){
  trail('Register report');
  $('page-title').textContent=active.textContent.trim()+' report';
  $('page-content').innerHTML='<section class="section-report"></section>';
  sectionReport($('page-content').firstElementChild);return true;
 }
 if(state.page==='Business Tools'){
  const key=route[1];
  if(!Object.hasOwn(BUSINESS_TOOL_DEFS,key)){
   $('page-content').innerHTML='<div class="path-index">'+Object.entries(BUSINESS_TOOL_DEFS).map(([k,d])=>'<section><h2>'+pathLink(d.label,state.page,k)+'</h2><p>'+escapeHtml(d.desc)+'</p><small>'+businessToolRows(k).length+' records</small></section>').join('')+'</div>';
   return true;
  }
  state.toolTab=key;trail(BUSINESS_TOOL_DEFS[key].label);
 }
 if(state.page==='Team & Access'&&route[1]==='member'){
  const m=state.memberships.find(x=>String(x.id)===route[2]);
  if(!m){$('page-content').textContent='This person is unavailable.';return true}
  const name=m.display_name||'Team member';trail(name);
  $('page-content').innerHTML='<article class="file-view"><h2>'+escapeHtml(name)+'</h2><h3>Account details</h3><dl><dt>Role</dt><dd>'+escapeHtml(m.role)+'</dd><dt>Joined</dt><dd>'+escapeHtml(m.created_at?new Date(m.created_at).toLocaleDateString():'—')+'</dd><dt>Account ID</dt><dd>'+escapeHtml(m.user_id)+'</dd></dl>'+(canAdmin()&&state.mode==='online'?'<button class="button" id="profile-role">Change role</button>':'')+'</article>';
  $('profile-role')?.addEventListener('click',()=>changeMemberRole(m.id));return true;
 }
 return false;
}
function trail(name){
 $('recent-pages').append(' / ',String(name));
}
function recordFile(r,config,kind){
 const name=r.data[config.fields[0][0]]||'Untitled';
 trail(name);
 const fields=config.fields.slice(1).filter(([key])=>key!=='notes');
 const date=v=>v?new Date(v).toLocaleString():'—';
 $('page-content').innerHTML=`<article class="file-view"><h2>${escapeHtml(name)}</h2>
 <div class="row-actions">${canEdit()?'<button class="button primary" id="file-edit">Edit record</button>':''}${canAdmin()?'<button class="button danger" id="file-delete">Delete</button>':''}</div>
 <h3>Details</h3><dl>${fields.map(([key,title])=>'<dt>'+escapeHtml(title)+'</dt><dd>'+escapeHtml(r.data[key]??'—')+'</dd>').join('')}</dl>
 <h3>Notes</h3><p>${escapeHtml(r.data.notes||'No notes recorded.')}</p>
 <h3>Record history</h3><dl><dt>Created</dt><dd>${date(r.created_at)}</dd><dt>Last updated</dt><dd>${date(r.updated_at||r.created_at)}</dd><dt>Record ID</dt><dd>${escapeHtml(r.id)}</dd></dl></article>`;
 $('file-edit')?.addEventListener('click',()=>openRecordDialog(kind,r));
 $('file-delete')?.addEventListener('click',()=>deleteRecord(r.id));
}

function renderAdminSettings(){
 const host=$('page-content');
 if(!canAdmin()){host.innerHTML='<div class="file-view">Only owners and administrators can open this page.</div>';return}
 const contacts=registerRows('customer'),emails=new Map();
 for(const r of contacts){
  const email=String(r.data.email||'').trim().toLowerCase();
  if(!email)continue;
  if(!emails.has(email))emails.set(email,[]);
  emails.get(email).push(r);
 }
 const duplicates=[...emails.values()].filter(group=>group.length>1).flat();
 const issues=[
  ['Contacts sharing an email address','Customers',duplicates],
  ['No phone or email','Customers',contacts.filter(r=>!r.data.email&&!r.data.phone)],
  ['Open tasks without deadlines','Projects & Tasks',registerRows('task').filter(r=>isOpenStatus(r.data.status)&&!r.data.due_date&&!r.data.dueDate)],
  ['Documents without references','Business Management',registerRows('legal').filter(r=>!r.data.reference)]
 ];
 host.innerHTML='<article class="file-view admin-page"><h2>'+escapeHtml(state.business.name||'Workspace')+'</h2><p>'+escapeHtml(role())+' · '+(state.mode==='offline'?'This browser only':'Cloud workspace')+'</p>'+
 '<h3>Record checks</h3><p>Open a record to review it. These checks never change or merge entries.</p>'+
 issues.map(([title,page,rows])=>'<details><summary>'+title+' ('+rows.length+')</summary>'+(rows.map(r=>pathLink(r.data.name||r.data.title||'Untitled',page,'record',r.id)).join('')||'<p>No issues found.</p>')+'</details>').join('')+
 '<h3>Access and activity</h3>'+pathLink('Manage staff and roles','Team & Access')+pathLink('Review the audit log','Audit Log')+
 '<h3>Workspace and recovery</h3>'+pathLink('Workspace type, backups and imports','Settings')+'<button class="button" id="add-page-admin">Add business page</button></article>';
 $('add-page-admin').onclick=()=>{if(canAdmin())addBusinessPage().catch(showError)};
}
