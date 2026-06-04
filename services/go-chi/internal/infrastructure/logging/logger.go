package logging

import (
	"encoding/json"
	"fmt"
	"os"
	"time"
)

type Level string

const (
	LevelDebug Level = "debug"
	LevelInfo  Level = "info"
	LevelWarn  Level = "warn"
	LevelError Level = "error"
)

type Context map[string]interface{}

type Logger struct {
	service string
}

func New(service string) *Logger {
	return &Logger{service: service}
}

func (l *Logger) log(level Level, message string, ctx Context) {
	entry := map[string]interface{}{
		"timestamp": time.Now().UTC().Format(time.RFC3339),
		"level":     level,
		"service":   l.service,
		"message":   message,
	}
	for k, v := range ctx {
		entry[k] = v
	}
	data, _ := json.Marshal(entry)
	if level == LevelError {
		fmt.Fprintln(os.Stderr, string(data))
		return
	}
	fmt.Println(string(data))
}

func (l *Logger) Debug(message string, ctx Context) {
	l.log(LevelDebug, message, ctx)
}

func (l *Logger) Info(message string, ctx Context) {
	l.log(LevelInfo, message, ctx)
}

func (l *Logger) Warn(message string, ctx Context) {
	l.log(LevelWarn, message, ctx)
}

func (l *Logger) Error(message string, ctx Context) {
	l.log(LevelError, message, ctx)
}
