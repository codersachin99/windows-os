/** Frozen wordpad.js 42b0 datetime dialog, lines 19000–19090.
 * Capture one clock instant for every option to avoid mixed dates at midnight. */
export const SOURCE_WORDPAD_DATETIME_FORMATS=[
  "m/dd/yyyy","m/dd/yy","mm/dd/yyyy","mm/dd/yy","yy/mm/dd","yyyy-mm-dd",
  "month dd, yyyy","dd month, yyyy","d, month dd, yyyy","HH:MM","HH:MM:SS"
] as const;
export type WordpadDateTimeFormat=typeof SOURCE_WORDPAD_DATETIME_FORMATS[number];
export function sourceWordpadDateTimeOptions(date:Date,locale="en-US"){
  const pad=(n:number)=>String(n).padStart(2,"0");
  const m=date.getMonth()+1,mm=pad(m),dd=pad(date.getDate()),yyyy=String(date.getFullYear()),yy=yyyy.slice(-2);
  const month=date.toLocaleDateString(locale,{month:"long"});
  const day=date.toLocaleDateString(locale,{weekday:"long"});
  const hours=pad(date.getHours()),minutes=pad(date.getMinutes()),seconds=pad(date.getSeconds());
  const values=[m+"/"+dd+"/"+yyyy,m+"/"+dd+"/"+yy,mm+"/"+dd+"/"+yyyy,mm+"/"+dd+"/"+yy,
    yy+"/"+mm+"/"+dd,yyyy+"-"+mm+"-"+dd,month+" "+dd+", "+yyyy,dd+" "+month+", "+yyyy,
    day+", "+month+" "+dd+", "+yyyy,hours+":"+minutes,hours+":"+minutes+":"+seconds];
  return SOURCE_WORDPAD_DATETIME_FORMATS.map((value,index)=>({value,label:values[index]}));
}
