// What merchants say about subscriptions, business accounts, trade invoices and who may sign in, and how each is to be
// read on 28 December 2026. The empty string: none of these jobs. "maybe": only when nothing else answers it better.

export const BUSINESS_SENTENCES: Record<string, Array<[said: string, reading: string]>> = {
  'skipping a delivery': [
    ["Skip Emma's next delivery", 'skip [Emma]'], ['Skip Emma Collins’s next delivery', 'skip [Emma Collins]'], ['skip the next delivery for Emma Collins', 'skip [Emma Collins]'],
    ['Skip the next delivery of Emma Collins please', 'skip [Emma Collins]'], ['Can you skip Emma’s next order?', 'skip [Emma]'], ['Skip S-1001', 'skip [S-1001]'], ['skip the next delivery of S-1001', 'skip [S-1001]'],
    ['skip subscription S-1001', 'skip [S-1001]'], ['Skip a delivery', 'skip -'], ['skip a delivery for Emma', 'skip [Emma]'], ['Emma Collins wants to skip her next delivery', 'skip [Emma Collins]'],
    ['Skip her next delivery', 'skip [this]'], ['skip the next delivery', 'skip [this]'], ['Skip the next one for Jacob Turner', 'skip [Jacob Turner]'], ["skip Emma's subscription this month", 'skip [Emma] unclear: this month'],
    ["Skip Emma's next two deliveries", 'skip [Emma] unclear: two'], ["Skip Emma's delivery in June", 'skip [Emma] unclear: in June'],
  ],
  'pausing and starting again': [
    ["Pause Olivia's subscription", 'pause [Olivia]'], ['Pause Olivia Bennett’s deliveries', 'pause [Olivia Bennett]'], ['pause the subscription of Olivia Bennett', 'pause [Olivia Bennett]'], ['Pause subscription S-1003', 'pause [S-1003]'],
    ['pause S-1003', 'pause [S-1003]'], ['Put S-1003 on hold', 'pause [S-1003]'], ["put Olivia's subscription on hold", 'pause [Olivia]'], ['Pause this subscription', 'pause [this]'], ['pause a subscription', 'pause -'],
    ["Pause Olivia's subscription until March", 'pause [Olivia] unclear: until March'], ["pause olivia's subscription for two months", 'pause [olivia] unclear: for two months'],
    ["Resume Sophie's subscription", 'resume [Sophie]'], ['restart the subscription for Sophie Hayes', 'resume [Sophie Hayes]'], ['Unpause S-1005', 'resume [S-1005]'], ["Reactivate Sophie's subscription", 'resume [Sophie]'],
    ['start Sophie’s subscription again', 'resume [Sophie]'], ['Take S-1005 off hold', 'resume [S-1005]'],
  ],
  'moving a delivery': [
    ["Move Jacob's next delivery to January 20", 'move [Jacob] to 2027-01-20'], ['Change the next delivery date for Jacob Turner to Jan 20', 'move [Jacob Turner] to 2027-01-20'], ['Move the next charge of S-1002 to 20 January', 'move [S-1002] to 2027-01-20'],
    ["Push Emma's next delivery back two weeks", 'move [Emma] by 14'], ["Delay Jacob's next delivery by 10 days", 'move [Jacob] by 10'], ["Postpone Jacob's delivery by a week", 'move [Jacob] by 7'], ["Push back Jacob's next delivery by a week", 'move [Jacob] by 7'],
    ["Bring Emma's next delivery forward by a week", 'move [Emma] by -7'], ["Move Jacob's next delivery", 'move [Jacob] to ?'], ["Move Jacob's next delivery to next Friday", 'move [Jacob] to 2027-01-01'],
    ["Reschedule Jacob's delivery", 'move [Jacob] to ?'], ["Move Jacob's next delivery to when he is back", 'move [Jacob] to ? unclear: when he is back'],
  ],
  'what the subscription’s page finishes': [
    ["Cancel Emma's subscription", 'open cancel [Emma]'], ['cancel subscription S-1001', 'open cancel [S-1001]'], ['End the subscription of Emma Collins', 'open cancel [Emma Collins]'], ['Cancel a subscription', 'open cancel -'],
    ["Retry Noah's payment", 'open retry [Noah]'], ["Retry Noah Patel's renewal", 'open retry [Noah Patel]'], ['retry the payment for S-1006', 'open retry [S-1006]'], ["Charge Emma's subscription now", 'open charge [Emma]'],
    ["Change Emma's plan", 'open plan [Emma]'], ["Change the quantity of Emma's subscription to 2", 'open quantity [Emma] beside: to 2'], ["Change the address on Emma's subscription", 'open address [Emma]'], ["Swap the product in Maya's subscription", 'open product [Maya]'],
  ],
  'looking one up': [
    ["Show Emma's subscription", 'show [Emma]'], ['Show me the subscription of Emma Collins', 'show [Emma Collins]'], ['What is S-1001?', 'show [S-1001]'], ['S-1001', 'show [S-1001]'], ["When is Emma's next delivery?", 'show [Emma]'],
    ['When does Emma Collins renew?', 'show [Emma Collins]'], ["Is Sophie's subscription paused?", 'show [Sophie]'], ["Why did Noah's renewal fail?", 'show [Noah]'], ['When is Olivia Bennett charged next?', 'show [Olivia Bennett]'],
    ['Does Emma have a subscription?', 'show [Emma]'], ['open subscription S-1001', 'show [S-1001]'],
  ],
  'some of them': [
    ['Which subscriptions are paused?', 'subs [Paused]'], ['Show the paused subscriptions', 'subs [Paused]'], ['How many active subscriptions do we have?', 'subs [Active] count'], ['How many subscriptions do we have?', 'subs [all] count'],
    ['Which renewals failed?', 'subs [Payment failed]'], ['Any failed renewals?', 'subs [Payment failed]'], ['Which subscription payments failed?', 'subs [Payment failed]'], ['Which renewals are on hold?', 'subs [On hold]'],
    ['Which subscriptions renew this week?', 'subs [2026-12-28..2027-01-03]'], ['What subscriptions are due in January?', 'subs [2027-01-01..2027-01-31]'], ['Who renews next week?', 'subs [2027-01-04..2027-01-10]'], ['Which deliveries go out this week?', 'maybe subs [2026-12-28..2027-01-03]'],
    ['Who cancelled their subscription?', 'subs [Cancelled]'], ['Show subscriptions for Unwind', 'subs [of Unwind]'],
  ],
  'business applications': [
    ['Any applications waiting?', 'applications [Pending]'], ['Which business applications are waiting?', 'applications [Pending]'], ['Show the pending applications', 'applications [Pending]'], ['How many applications are waiting?', 'applications [Pending] count'],
    ['Who applied for a business account?', 'applications [Pending]'], ['Any new business accounts to approve?', 'applications [Pending]'], ['Are there trade applications to review?', 'applications [Pending]'], ['Show rejected applications', 'applications [Rejected]'],
    ["Show Riverbend Strength's application", 'application [Riverbend Strength]'], ['Show application TA-1001', 'application [TA-1001]'], ['TA-1001', 'application [TA-1001]'], ['Approve Riverbend Strength', 'maybe application [Riverbend Strength] approve'],
    ['Approve the application from Riverbend Strength', 'application [Riverbend Strength] approve'], ['Reject the Harlow Pharmacy application', 'application [Harlow Pharmacy] reject'], ['Approve TA-1001', 'application [TA-1001] approve'],
    ['Approve all applications', 'applications [Pending] all'],
  ],
  'invoices and what is owed': [
    ['Any overdue invoices?', 'invoices [Overdue]'], ['Which invoices are overdue?', 'invoices [Overdue]'], ['Show unpaid invoices', 'invoices [unpaid]'], ['Which invoices are open?', 'invoices [Open]'], ['How many invoices are overdue?', 'invoices [Overdue] count'],
    ['Who owes us money?', 'invoices [unpaid]'], ['How much are we owed?', 'invoices [unpaid]'], ['How much does Northside Tire owe us?', 'invoices [unpaid of Northside Tire]'], ['What does Northside owe?', 'invoices [unpaid of Northside]'],
    ["Show Northside's invoices", 'invoices [of Northside]'], ['Invoices for Saltwater Sweets', 'invoices [of Saltwater Sweets]'], ['Show invoice INV-1002', 'invoice [INV-1002]'], ['INV-1002', 'invoice [INV-1002]'], ['Is INV-1002 paid?', 'invoice [INV-1002]'],
    ['what did Northside pay us', 'maybe invoices [Paid of Northside]'], ['How much has Northside Tire paid?', 'maybe invoices [Paid of Northside Tire]'],
    ['Mark INV-1002 as paid', 'invoice [INV-1002] pay'], ['Record a payment for INV-1002', 'invoice [INV-1002] pay'], ['Has Northside paid?', 'maybe invoices [unpaid of Northside]'],
  ],
  'inviting somebody': [
    ['Invite tom@example.com as a stock counter', 'invite [tom@example.com] as stock counter'], ['Invite Tom as a stock counter', 'invite [] Tom as stock counter'], ['Invite tom@example.com to my account', 'invite [tom@example.com]'],
    ['Add tom@example.com as an admin', 'invite [tom@example.com] as admin'], ['Invite tom@example.com and ann@example.com as marketing managers', 'invite [tom@example.com ann@example.com] as marketing managers'], ['Invite a new user', 'invite []'],
    ['Give tom@example.com read-only access', 'invite [tom@example.com] as read-only'], ['Invite a colleague as a campaign manager', 'invite [] as campaign manager'], ['Add a team member', 'invite []'], ['Invite tom@example.com with the MSC Agent role', 'invite [tom@example.com] as MSC Agent'],
    ['send an invite to tom@example.com', 'invite [tom@example.com]'],
  ],
  // What two reviewers said on 28 December 2026 and the first version got wrong.
  'whoever is named is meant, and nothing is dropped': [
    ['cancel the subscription for the customer Jacob Turner', 'open cancel [Jacob Turner]'], ['cancel the subscription Jacob has', 'open cancel [Jacob]'], ['charge the subscription of my customer Jacob', 'open charge [Jacob]'], ['cancel the subscription for our customer Jacob', 'open cancel [Jacob]'],
    ['move the next delivery for my customer Jacob to January 20', 'move [Jacob] to 2027-01-20'], ['Move the next delivery of Jacob to January 20', 'move [Jacob] to 2027-01-20'], ['Push the next delivery for Jacob Turner back two weeks', 'move [Jacob Turner] by 14'],
    ['Cancel the subscription for olivia@other.com', 'open cancel [olivia@other.com]'], ['Skip the next delivery for emma.collins@example.com', 'skip [emma.collins@example.com]'], ["Skip Mr Turner's next delivery", 'skip [Turner]'], ["Pause Ms Bennett's subscription", 'pause [Bennett]'],
    ['skip emmas next delivery', 'skip [emmas]'], ['pause olivia', 'maybe pause [olivia]'], ["Cancel Emma's subscription at the end of March", 'open cancel [Emma] beside: at the end of March'], ["Charge Emma's subscription $20", 'open charge [Emma] beside: $20'], ["Cancel Emma's subscription now", 'open cancel [Emma]'],
    ['Pause a subscription until March', 'pause - unclear: until March'], ['Skip a delivery in June', 'skip - unclear: in June'], ["Push Emma's next delivery back a month", 'move [Emma] by 1 months'], ["Postpone Jacob's next delivery to the 30th", 'move [Jacob] to 2026-12-30 later: to the 30th'],
    ["Move Jacob's next delivery from January 14 to January 20", 'move [Jacob] to 2027-01-20'], ["Change Jacob's next delivery to January 20", 'move [Jacob] to 2027-01-20'], ["Move Jacob's next delivery to today", 'move [Jacob] to 2026-12-28'],
    ['Put Olivia on the monthly plan', 'open plan [Olivia] beside: the monthly plan'], ["Change Olivia's plan to the 3-month supply", 'open plan [Olivia] beside: to the 3-month supply'], ["retry Noah's", 'maybe open retry [Noah]'],
  ],
  'lists by day, product, customer or store': [
    ['Which subscriptions renew today?', 'subs [2026-12-28..2026-12-28]'], ['Which renewals failed this month?', 'subs [Payment failed 2026-12-01..2026-12-31]'], ['Which subscriptions were cancelled in November?', 'subs [Cancelled 2026-11-01..2026-11-30]'],
    ['Which subscriptions were paused last week?', 'subs [Paused 2026-12-21..2026-12-27]'], ['Any subscriptions for Jacob?', 'subs [of Jacob]'], ['Do we have a subscription for Emma Collins?', 'subs [of Emma Collins]'], ['Show subscriptions on Daybloom', 'subs [of Daybloom]'],
    ['Which subscriptions are for the starter kit?', 'subs [of starter kit]'], ['Show subscriptions for “Clear Focus”', 'subs [of Clear Focus]'], ['Which subscriptions are for the Collagen+?', 'subs [of Collagen+]'],
  ],
  'applications, invoices and invitations in other words': [
    ["What's the status of Riverbend Strength's application?", 'application [Riverbend Strength]'], ['Show the oldest application', 'application [oldest]'], ['Approve the Riverbend Strength and Harlow Pharmacy applications', 'application [Riverbend Strength and Harlow Pharmacy] approve'],
    ['Show me the applications from Torqline', 'application [Torqline]'], ['approve riverbend strength', 'maybe application [riverbend strength] approve'], ['Cancel INV-1002', 'invoice [INV-1002] beside: Cancel INV-1002'], ['Send a reminder for INV-1002', 'invoice [INV-1002] beside: Send a reminder for INV-1002'],
    ['Northside paid INV-1002', 'invoice [INV-1002] pay'], ['INV-1002 is paid', 'invoice [INV-1002] pay'], ['Record a payment of $200 for INV-1002', 'invoice [INV-1002] pay beside: $200'], ['Mark invoice INV-1001 of Saltwater Sweets as paid', 'invoice [INV-1001 of Saltwater Sweets] pay'],
    ["Show Northside's overdue invoices", 'invoices [Overdue of Northside]'], ['Does Northside owe us money?', 'invoices [unpaid of Northside]'], ["Who hasn't paid us yet?", 'invoices [unpaid]'], ['How much did Emma pay?', 'maybe invoices [Paid of Emma]'],
    ['Invite my colleague tom@example.com as a stock counter', 'invite [tom@example.com] as stock counter'], ['Invite ann@example.com as a stock counter and campaign manager', 'invite [ann@example.com] as stock counter and campaign manager'],
  ],
  'none of these': [
    ['cancel the subscription campaign', ''], ['Pause the renewal campaign', ''], ['Move the renewal campaign to Friday', ''], ['Retry the payment for order 40003', ''], ['Move the delivery of order 40003 to Friday', ''], ['Add emma@example.com', ''], ['Add emma@example.com to the store', ''],
    ['Pause the welcome journey', ''], ['Skip the tour', ''], ['skip this step', ''], ['Skip it', ''], ['Cancel order 128874', ''], ['Cancel my subscription', ''], ['Cancel my plan', ''], ['How do subscriptions work?', ''], ['Take me to subscriptions', ''],
    ['How many subscribers do we have?', ''], ['Save a segment of subscribers with a gmail address', ''], ['Build an automation for new subscribers', ''], ['Text my subscribers about the sale', ''], ['Show subscription revenue over time', ''],
    ['Take me to business applications', ''], ['How do I approve an application?', ''], ['Open invoices', ''], ['Show my Maropost invoice', ''], ['Show my billing invoices', ''], ['Invite my VIPs to the sale', ''], ['Invite customers to leave a review', ''],
    ['Write an email inviting customers to our store opening', ''], ['Add tom@example.com to my newsletter list', ''], ['Add tom@example.com as a contact', ''], ['Approve the stocktake', ''], ['Move 10 Glide 350 to Texas', ''], ['When is my next delivery?', ''],
    ['Remove Tom from the account', ''], ['What does a stock counter see?', ''], ['When does the trial renew?', ''], ['Change my plan', ''], ['How much does shipping cost us?', ''], ['Where is order 128874?', ''], ['Pause it', ''], ['Resume the welcome journey', ''],
    ['Create a subscription plan', ''], ['Move the campaign to Friday', ''], ['Show me the profit tour', ''],
  ],
}
