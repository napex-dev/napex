Stat_Ticket a = new Stat_Ticket();
Stat_Ticket b = new Stat_Ticket();
System.debug(a.num + ' ' + b.num);
System.debug(Stat_Ticket.count());
System.debug(Stat_Ticket.issued);
Stat_Ticket.issued = 10;
System.debug(new Stat_Ticket().num);
