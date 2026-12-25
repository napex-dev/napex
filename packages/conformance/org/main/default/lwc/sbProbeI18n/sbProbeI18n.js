import { LightningElement } from 'lwc';
import i18n_locale from '@salesforce/i18n/locale';
import i18n_lang from '@salesforce/i18n/lang';
import i18n_dir from '@salesforce/i18n/dir';
import i18n_currency from '@salesforce/i18n/currency';
import i18n_timeZone from '@salesforce/i18n/timeZone';
import i18n_firstDayOfWeek from '@salesforce/i18n/firstDayOfWeek';
import i18n_dateTime_shortDateFormat from '@salesforce/i18n/dateTime.shortDateFormat';
import i18n_dateTime_mediumDateFormat from '@salesforce/i18n/dateTime.mediumDateFormat';
import i18n_dateTime_longDateFormat from '@salesforce/i18n/dateTime.longDateFormat';
import i18n_dateTime_shortTimeFormat from '@salesforce/i18n/dateTime.shortTimeFormat';
import i18n_dateTime_mediumTimeFormat from '@salesforce/i18n/dateTime.mediumTimeFormat';
import i18n_dateTime_shortDateTimeFormat from '@salesforce/i18n/dateTime.shortDateTimeFormat';
import i18n_dateTime_mediumDateTimeFormat from '@salesforce/i18n/dateTime.mediumDateTimeFormat';
import i18n_dateTime_longDateTimeFormat from '@salesforce/i18n/dateTime.longDateTimeFormat';
import i18n_number_decimalSeparator from '@salesforce/i18n/number.decimalSeparator';
import i18n_number_groupingSeparator from '@salesforce/i18n/number.groupingSeparator';
import i18n_number_currencySymbol from '@salesforce/i18n/number.currencySymbol';
import i18n_number_numberFormat from '@salesforce/i18n/number.numberFormat';
import i18n_number_percentFormat from '@salesforce/i18n/number.percentFormat';
import i18n_number_currencyFormat from '@salesforce/i18n/number.currencyFormat';
import i18n_number_minusSign from '@salesforce/i18n/number.minusSign';
import i18n_number_plusSign from '@salesforce/i18n/number.plusSign';
import i18n_number_percentSign from '@salesforce/i18n/number.percentSign';
import i18n_number_exponentialSign from '@salesforce/i18n/number.exponentialSign';
import i18n_number_infinity from '@salesforce/i18n/number.infinity';
import i18n_number_nan from '@salesforce/i18n/number.nan';
import i18n_number_perMilleSign from '@salesforce/i18n/number.perMilleSign';
import i18n_number_superscriptingExponentSign from '@salesforce/i18n/number.superscriptingExponentSign';
import i18n_common_digits from '@salesforce/i18n/common.digits';
import i18n_common_calendarData from '@salesforce/i18n/common.calendarData';
import i18n_defaultCalendar from '@salesforce/i18n/defaultCalendar';
import i18n_defaultNumberingSystem from '@salesforce/i18n/defaultNumberingSystem';
import i18n_showJapaneseCalendar from '@salesforce/i18n/showJapaneseCalendar';

const I18N = {
    'locale': i18n_locale,
    'lang': i18n_lang,
    'dir': i18n_dir,
    'currency': i18n_currency,
    'timeZone': i18n_timeZone,
    'firstDayOfWeek': i18n_firstDayOfWeek,
    'dateTime.shortDateFormat': i18n_dateTime_shortDateFormat,
    'dateTime.mediumDateFormat': i18n_dateTime_mediumDateFormat,
    'dateTime.longDateFormat': i18n_dateTime_longDateFormat,
    'dateTime.shortTimeFormat': i18n_dateTime_shortTimeFormat,
    'dateTime.mediumTimeFormat': i18n_dateTime_mediumTimeFormat,
    'dateTime.shortDateTimeFormat': i18n_dateTime_shortDateTimeFormat,
    'dateTime.mediumDateTimeFormat': i18n_dateTime_mediumDateTimeFormat,
    'dateTime.longDateTimeFormat': i18n_dateTime_longDateTimeFormat,
    'number.decimalSeparator': i18n_number_decimalSeparator,
    'number.groupingSeparator': i18n_number_groupingSeparator,
    'number.currencySymbol': i18n_number_currencySymbol,
    'number.numberFormat': i18n_number_numberFormat,
    'number.percentFormat': i18n_number_percentFormat,
    'number.currencyFormat': i18n_number_currencyFormat,
    'number.minusSign': i18n_number_minusSign,
    'number.plusSign': i18n_number_plusSign,
    'number.percentSign': i18n_number_percentSign,
    'number.exponentialSign': i18n_number_exponentialSign,
    'number.infinity': i18n_number_infinity,
    'number.nan': i18n_number_nan,
    'number.perMilleSign': i18n_number_perMilleSign,
    'number.superscriptingExponentSign': i18n_number_superscriptingExponentSign,
    'common.digits': i18n_common_digits,
    'common.calendarData': i18n_common_calendarData,
    'defaultCalendar': i18n_defaultCalendar,
    'defaultNumberingSystem': i18n_defaultNumberingSystem,
    'showJapaneseCalendar': i18n_showJapaneseCalendar,
};

export default class SbProbeI18n extends LightningElement {
    report = JSON.stringify(I18N, null, 2);
}
