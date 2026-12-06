package main

import (
	"context"
	"errors"
	"flag"
	"fmt"
	"log"
	"net"
	"net/http"
	"os"
	"os/signal"
	"syscall"
	"time"

	"github.com/QuantumNous/new-api/tools/ide-resume-proxy/proxy"
)

func main() {
	listenAddress := flag.String("listen", "127.0.0.1:8790", "local address for AI IDEs to connect to")
	flag.Parse()

	host, _, err := net.SplitHostPort(*listenAddress)
	if err != nil {
		log.Fatalf("invalid -listen address: %v", err)
	}
	listenIP := net.ParseIP(host)
	if listenIP == nil || !listenIP.IsLoopback() {
		log.Fatal("-listen must bind to a loopback address to keep the local API key private")
	}

	client, err := proxy.New()
	if err != nil {
		log.Fatalf("invalid upstream: %v", err)
	}

	listener, err := net.Listen("tcp", *listenAddress)
	if err != nil {
		log.Fatalf("listen failed: %v", err)
	}

	ctx, stop := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
	defer stop()
	go client.CleanupLoop(ctx)

	server := &http.Server{
		Handler:           client.Handler(),
		ReadHeaderTimeout: 5 * time.Second,
		IdleTimeout:       90 * time.Second,
		MaxHeaderBytes:    32 << 10,
	}
	go func() {
		<-ctx.Done()
		shutdownCtx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
		defer cancel()
		if err := server.Shutdown(shutdownCtx); err != nil {
			log.Printf("shutdown failed: %v", err)
			if closeErr := server.Close(); closeErr != nil {
				log.Printf("force close failed: %v", closeErr)
			}
		}
	}()

	fmt.Printf("IDE resume proxy listening on http://%s and forwarding to %s\n", listener.Addr(), proxy.NewAPIOrigin)
	if err := server.Serve(listener); err != nil && !errors.Is(err, http.ErrServerClosed) {
		log.Fatalf("server failed: %v", err)
	}
}
