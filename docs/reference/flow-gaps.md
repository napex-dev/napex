# Flow gaps

The rare cases where a flow stops the test with `not implemented`, one to a line. The [last section](#the-same-in-an-org) lists what may look like one and is not. What each element does is in the [table of flow elements](compatibility.md#flows).

To see which steps of your own flows are not built, run [`napex gaps`](cli/gaps.md#flows). A gap that depends on a value shows only in a run: [`napex test --census`](cli/test.md#--census) finds those.

## Starting a flow

These stop the test in entry conditions:

- A date or date/time as the value.
- Starts With, Ends With, In and Not In with anything but a literal text.
- Starts With and Ends With on a number, currency, percent, checkbox, date, date/time or time field.
- In and Not In on those fields, and on a multi-select picklist, lookup or Id field.
- `$User.Id` and `$Profile.Name` in an entry formula.

So does delivering more than 450 platform events at once to a flow.

## Get Records

- In and Not In on a whole number (such as `NumberOfEmployees`), percent or time field. Not In on a multi-select picklist.
- Contains, Starts With and Ends With on a number, currency, percent, checkbox, date, date/time or time field.
- Contains on a multi-select picklist, where a value the picklist does not define makes the answer depend on past records.
- A filter that crashes an org, such as In with a collection of dates passed in from Apex.
- Reading the message of a failed filter that has no recorded text: one joined by OR, one beside two others, or one on a long text area or a multi-select picklist.
- A failed filter with no such text that nothing catches in a test.
- Handing a decimal number, percent, date, date/time, time or multi-select field of the first record to a single variable.
- Handing a field to a variable of another type. A text variable takes a text, picklist, email, phone, URL, Id or lookup field, a number variable a whole number or currency field, a currency variable a currency field, and a Boolean variable a checkbox.

## Create Records

- A fault path, where the org refuses a collection of more than one record.
- A record whose owner is empty.
- A subflow's output that the flow names anywhere else.
- An empty collection or record variable, in a flow that a platform event starts.
- Reading the Id of a record that was not created, in a record-triggered flow.
- Reading that Id in Contains, Starts With or Ends With, which crash an org.

## Update Records

- Operators and fields that [Get Records](#get-records) stops on.
- A record or a list that a subflow or an Apex action stored automatically.
- Two records with one Id, in a flow that runs for a save or a platform event.
- `$Record` with conditions, in any flow but an after-save one.
- `$Record` with a condition other than Equal To, Not Equal To and Is Null.
- `$Record` with a condition on a field that the flow updated on it before.
- The parent or the children of `$Record` without conditions, in any flow but an after-save one.
- The parent of `$Record` with conditions, in any flow but a before-delete one.
- The children of `$Record` with conditions.
- The parent of `$Record` before a delete, with a condition other than Equal To on a checkbox.
- The parent of `$Record`, through a lookup to more than one object.
- Two different values for one parent in one save, where the parent has a trigger or a record-triggered flow that runs.

## Delete Records

- Deleting by filters.
- `$Record`, in any flow but an after-save one.
- A record or a list that a subflow or an Apex action stored automatically.
- Two records with one Id.
- An empty collection or record variable, in a flow that a platform event starts.

## Decision

- A date or date/time written into the condition itself.
- Starts With and Ends With on a number whose text in an org is not known, such as a currency field.

## Assignment

- Add and Subtract on a field of `$Record`.
- Adding `$Record`, or an output of another element than Get Records or a loop, to a record collection.
- Adding to a collection of numbers or currencies, and adding a value to a collection of checkboxes.
- Removing items from a collection.

## Loop

- Putting each item in a variable that is not a record variable.
- Putting each item in a record variable that the flow also assigns as a whole.

## Subflow

- A fault inside the subflow.
- An empty date, number, checkbox or record field given to a text variable of the subflow.

## Stored outputs

What a subflow or an Apex action stores automatically under its own name. These stop the test:

- Reading an output of an Apex action that is an Apex class, a DateTime, or a list of anything but records or texts.
- A record or a list of an Apex action in a text template.
- A currency, a date/time or a number of 1000 or more of a stored record or a subflow in a text template.
- An unset checkbox of a stored record.

## Send Email

- CC and BCC addresses given as a collection. A text runs.
- A logged email with more than one typed address, CC address or BCC address. An org does not keep their order.
- A logged email from a template, without a recipient.
- Reading the text of a logged email whose HTML holds markup that is not recorded, such as a `<script>`, a `>` inside an attribute or a comment, or an entity that is not recorded, such as `&eacute;`.
- Reading the HTML body of a logged email that is a page starting with a doctype.

## Send Custom Notification

- A notification type Id that the flow holds as a constant, when the type is not in a `CustomNotificationType.csv` of the [seed folder](configuration.md#seed-data).
- A target page reference.
- A group or an opportunity as a recipient.
- Some pairs of wrong inputs.

## Variables and constants

- A default for a collection, and a default that names a formula.
- A default of 10 or more, or one that names another number, when an action or a field of a record variable takes it.
- A text constant anywhere but in a default, as the input of an Apex action or Send Email, or as the value of a field that is assigned, written or filtered on.
- An empty text constant, as an input that an action requires.
- A text constant with a line break, written to a field that is not a text area.
- A text constant with space around it, written before a save.
- A number constant anywhere but in a default, Starts With and Ends With.
- Any other constant outside a default.
- A value with an input mode other than Custom and Resource.

## Values written as text

A number, a date or a checkbox becomes text when a flow writes it to a text field or a text variable. These stop the test:

- A user whose locale is not `en_US`, `en_GB`, `en_CA`, `en_IN`, `da_DK`, `de_DE`, `de_CH`, `fr_FR` or `ja_JP`.
- The name of a month in a language other than English, Danish, German and French.
- AM or PM in a pair of locale and language that is not recorded.
- A currency other than USD.
- A number from a constant or from an action's output.
- A number given to a picklist variable.
- A time before 1900.

A Time field that a flow gave a value of another type stops the test when it is saved.

## Formulas and text templates

- A formula that reads a variable, other than a text variable, a number variable in a number or text formula, and a date variable in a date/time formula.
- A formula that reads the item of a loop, other than a loop over texts in a text formula.
- A formula that reads the item of a loop outside that loop.
- `BEGINS` over a text with no value.
- A currency variable in a text template.
- A number of 1000 or more of a parent record in a text template.

## Global variables and parent records

- Fields of `$User` other than `$User.Id`, and fields of `$Profile` other than `$Profile.Name` in a formula.
- `$Permission`, `$Organization` and `$CustomMetadata`.
- A parent field of a saved record whose lookup is known to be empty.
- A parent field of `$Record__Prior` in a save that makes the record.
- A parent field of `$Record__Prior` in an after-save flow, when the save saves that parent too.
- A parent field of `$Record__Prior` through a lookup to more than one object.

## The same in an org

These may surprise, and are no gaps:

- Create Records of an empty collection or record variable goes on, and still costs one DML statement and one row.
- Delete Records of an empty collection or record variable fails with no DML, for every record of the save that reaches it.
- Create Records gives the Ids to the flow's own copies. A record that Apex passed in stays without one.
- Reading the Id of a record after its Create Records took the fault path fails.
- A write to a field of a loop item reaches neither the collection nor the records Apex passed in.
- An output record collection is a new list of the same records.
- A lookup assigned on an empty record variable starts a record. Create Records leaves an empty lookup out, and refuses an empty record type or master.
- After a failed statement with a fault path, the rows that did save stay saved.
- A stored output is that of the element's last call, and empty before the first.
- Create Records of a record or a list that an Apex action stored writes the Ids into it.
- `$User.Id` is the 15-character Id.
- A logged email is refused for a related record that is deleted or whose object does not allow activities, and for a Lead as the recipient.
- Update Records of a collection that holds two records with one Id fails.
- A date beside a date/time counts as midnight GMT.
- An empty number or date equals only an empty one, and comes before every value.
- In an entry condition, In with a literal text is never met, and Not In always is.
- A number given to a whole number field is cut to a whole one.
