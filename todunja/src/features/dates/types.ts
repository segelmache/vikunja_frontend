export interface DatePickerResult {
	// ISO timestamp, or the "no date" zero time.
	due: string
	repeat_after: number
	repeat_mode: number
}
